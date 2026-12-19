import assert from 'node:assert/strict'
import test from 'node:test'
import bcrypt from 'bcrypt'
import { createApp } from '../src/app.js'
import { getJwtSecret, signAdmin } from '../src/auth.js'
import { makeBookingCode } from '../src/services/booking.service.js'
import { rowsToOperationalCsv } from '../src/services/analytics.service.js'

const ROOM_A01 = '11111111-1111-4111-8111-111111111111'
const ROOM_A02 = '22222222-2222-4222-8222-222222222222'
const BOOKING_1 = '33333333-3333-4333-8333-333333333333'
const BOOKING_2 = '44444444-4444-4444-8444-444444444444'
const TENANT_1 = '55555555-5555-4555-8555-555555555555'
const ADMIN_1 = '66666666-6666-4666-8666-666666666666'

async function withServer(app, fn) {
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  try {
    await fn(baseUrl)
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
  }
}

test('getJwtSecret rejects missing or placeholder secret in production', () => {
  assert.throws(
    () => getJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'replace-with-a-long-random-secret' }),
    /JWT_SECRET/,
  )
  assert.equal(getJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'super-long-random-prod-key' }), 'super-long-random-prod-key')
})

test('makeBookingCode generates unique high-entropy codes within VARCHAR(25) in Jakarta timezone', () => {
  const codes = new Set(Array.from({ length: 50 }, () => makeBookingCode(new Date('2026-11-22'))))
  assert.equal(codes.size, 50)
  for (const code of codes) {
    assert.match(code, /^KKA-202611-[0-9A-F]{6}$/)
    assert.ok(code.length <= 25)
  }
  const earlyJakartaDec = makeBookingCode(new Date('2026-11-30T18:00:00Z'))
  assert.match(earlyJakartaDec, /^KKA-202612-[0-9A-F]{6}$/)
})

test('rowsToOperationalCsv formats BOM, escapes quotes, and neutralizes formula prefixes', () => {
  const csv = rowsToOperationalCsv([
    {
      room_number: 'A-01',
      room_type: 'Deluxe AC',
      room_status: 'OCCUPIED',
      price_monthly: 1500000,
      booking_code: 'KKA-202611-ABC123',
      booking_type: 'BOOKING',
      booking_status: 'APPROVED',
      promo_source: 'Website',
      planned_date: new Date('2026-11-25T00:00:00Z'),
      tenant_name: '=SUM(A1:A2), "Budi"',
      entry_date: '2026-11-25',
      due_date: '2026-12-25',
      rent_amount: 1500000,
      payment_status: 'PAID',
      lease_status: 'ACTIVE',
    },
  ])
  assert.ok(csv.startsWith('\ufeffroom_number,room_type'))
  assert.ok(csv.includes('"\'=SUM(A1:A2), ""Budi"""'))
  assert.ok(csv.includes('2026-11-25'))
})

test('POST /api/v1/chat works in AI_MOCK_MODE=true even when database pool is null', async () => {
  const app = createApp({
    dbPool: null,
    env: { AI_MOCK_MODE: 'true', FRONTEND_URL: 'http://localhost:5173' },
  })
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'sess_demo_1', message: 'Berapa harga sewa kamar?' }),
    })
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.status, 'success')
    assert.equal(body.data.intent, 'harga_ketersediaan')
    assert.equal(body.data.is_fallback, false)
    assert.equal(body.data.persisted, false)
  })
})

test('POST /api/v1/chat returns graceful Indonesian fallback when AI service fails', async () => {
  const calls = []
  const app = createApp({
    dbPool: null,
    env: { AI_MOCK_MODE: 'false', AI_SERVICE_URL: 'http://127.0.0.1:9', FRONTEND_URL: 'http://localhost:5173' },
    httpClient: {
      async post(url, _body, options) {
        calls.push({ url, timeout: options?.timeout })
        const error = new Error('timeout of 12000ms exceeded')
        error.code = 'ECONNABORTED'
        throw error
      },
    },
  })
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'sess_demo_2', message: 'Halo apakah ada kamar?' }),
    })
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.data.intent, 'fallback')
    assert.equal(body.data.is_fallback, true)
    assert.match(body.data.reply, /WhatsApp/i)
    assert.equal(calls.length, 1)
    assert.ok(calls[0].timeout > 0 && calls[0].timeout <= 12000)
  })
})

test('POST /api/v1/chat retries alternate AI paths only on 404', async () => {
  const urls = []
  const app = createApp({
    dbPool: null,
    env: { AI_MOCK_MODE: 'false', AI_SERVICE_URL: 'http://ai.local:8000', FRONTEND_URL: 'http://localhost:5173' },
    httpClient: {
      async post(url) {
        urls.push(url)
        if (urls.length === 1) {
          const error = new Error('Not Found')
          error.response = { status: 404 }
          throw error
        }
        return { data: { intent: 'lokasi', reply: 'Lokasi di Jl. Kaliurang.' } }
      },
    },
  })
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: 'sess_demo_3', message: 'Dimana lokasinya?' }),
    })
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.data.is_fallback, false)
    assert.equal(body.data.reply, 'Lokasi di Jl. Kaliurang.')
    assert.deepEqual(urls, ['http://ai.local:8000/api/v1/chat', 'http://ai.local:8000/predict'])
  })
})

test('POST /api/v1/bookings validates Joi fields in Indonesian and blocks OCCUPIED rooms with 409', async () => {
  const mockPool = {
    async query(sql) {
      if (sql.includes('FROM rooms WHERE id')) {
        return { rowCount: 1, rows: [{ id: ROOM_A02, status: 'OCCUPIED' }] }
      }
      throw new Error(`Unexpected query: ${sql}`)
    },
  }
  const app = createApp({ dbPool: mockPool, env: { JWT_SECRET: 'test-secret' } })
  await withServer(app, async (baseUrl) => {
    const invalidRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room_id: ROOM_A02,
        booking_type: 'BOOKING',
        applicant_name: 'A',
        whatsapp_number: '12345',
        planned_date: '2020-01-01',
        promo_source: 'Website',
      }),
    })
    assert.equal(invalidRes.status, 400)
    const invalidBody = await invalidRes.json()
    assert.equal(invalidBody.status, 'error')
    assert.ok(invalidBody.errors.length >= 3)
    assert.ok(invalidBody.errors.some((item) => item.field === 'whatsapp_number'))

    const conflictRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room_id: ROOM_A02,
        booking_type: 'BOOKING',
        applicant_name: 'Budi Santoso',
        whatsapp_number: '081234567890',
        planned_date: '2099-12-31',
        duration_months: 3,
        promo_source: 'Website',
      }),
    })
    assert.equal(conflictRes.status, 409)
    const conflictBody = await conflictRes.json()
    assert.match(conflictBody.message, /terisi/i)
  })
})

test('Admin booking approval transaction updates room to OCCUPIED for BOOKING, applies 3-month rate, and preserves AVAILABLE for SURVEY', async () => {
  const executed = []
  let insertedTenantParams = null
  const state = {
    bookings: new Map([
      [
        BOOKING_1,
        {
          id: BOOKING_1,
          room_id: ROOM_A01,
          booking_type: 'BOOKING',
          applicant_name: 'Budi Demo',
          whatsapp_number: '081234567890',
          planned_date: '2026-12-01',
          duration_months: 3,
          price_monthly: 1500000,
          price_quarterly: 4200000,
          room_status: 'AVAILABLE',
          status: 'PENDING',
        },
      ],
      [
        BOOKING_2,
        {
          id: BOOKING_2,
          room_id: ROOM_A01,
          booking_type: 'SURVEY',
          applicant_name: 'Siti Demo',
          whatsapp_number: '081234567891',
          planned_date: '2026-12-02',
          duration_months: 1,
          price_monthly: 1500000,
          price_quarterly: 4200000,
          room_status: 'AVAILABLE',
          status: 'PENDING',
        },
      ],
    ]),
  }

  const mockPool = {
    async connect() {
      return {
        async query(sql, params = []) {
          executed.push(sql.trim())
          if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] }
          if (sql.includes('FROM bookings b JOIN rooms r')) {
            const row = state.bookings.get(params[0])
            return row ? { rowCount: 1, rows: [row] } : { rowCount: 0, rows: [] }
          }
          if (sql.includes("UPDATE bookings SET status='APPROVED'")) {
            const row = state.bookings.get(params[0])
            row.status = 'APPROVED'
            return { rowCount: 1, rows: [row] }
          }
          if (sql.includes("UPDATE rooms SET status='OCCUPIED'")) {
            return { rowCount: 1, rows: [] }
          }
          if (sql.includes('INSERT INTO tenants')) {
            insertedTenantParams = params
            return { rowCount: 1, rows: [] }
          }
          throw new Error(`Unexpected tx query: ${sql}`)
        },
        release() {},
      }
    },
  }

  const customEnv = { JWT_SECRET: 'custom-injected-secret' }
  const token = signAdmin({ id: ADMIN_1, username: 'admin', name: 'Admin Demo' }, customEnv)
  const app = createApp({ dbPool: mockPool, env: customEnv })

  await withServer(app, async (baseUrl) => {
    const surveyRes = await fetch(`${baseUrl}/api/v1/bookings/${BOOKING_2}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'APPROVED' }),
    })
    assert.equal(surveyRes.status, 200)
    assert.ok(!executed.some((q) => q.includes("UPDATE rooms SET status='OCCUPIED'")))
    assert.ok(!executed.some((q) => q.includes('INSERT INTO tenants')))

    const bookingRes = await fetch(`${baseUrl}/api/v1/bookings/${BOOKING_1}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'APPROVED' }),
    })
    assert.equal(bookingRes.status, 200)
    assert.ok(executed.some((q) => q.includes("UPDATE rooms SET status='OCCUPIED'")))
    assert.ok(executed.some((q) => q.includes('INSERT INTO tenants')))
    assert.equal(insertedTenantParams[6], 1400000)
    assert.equal(insertedTenantParams[7], 3)

    const repeatRes = await fetch(`${baseUrl}/api/v1/bookings/${BOOKING_1}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'REJECTED' }),
    })
    assert.equal(repeatRes.status, 409)
  })
})

test('Admin login, tenant check-out reverting room to AVAILABLE, and protected routes work with custom JWT_SECRET', async () => {
  const passwordHash = await bcrypt.hash('admin123', 4)
  const executed = []
  let currentTenant = { id: TENANT_1, room_id: ROOM_A01, lease_status: 'ACTIVE' }
  let roomStatus = 'OCCUPIED'
  let hasOtherActive = false

  const mockPool = {
    async query(sql) {
      if (sql.includes('FROM admins WHERE username')) {
        return { rowCount: 1, rows: [{ id: ADMIN_1, username: 'admin', name: 'Pengelola', password_hash: passwordHash }] }
      }
      throw new Error(`Unexpected query: ${sql}`)
    },
    async connect() {
      return {
        async query(sql) {
          executed.push(sql.trim())
          if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] }
          if (sql.includes('SELECT * FROM tenants WHERE id=')) {
            return { rowCount: 1, rows: [currentTenant] }
          }
          if (sql.includes('SELECT id, status FROM rooms WHERE id=')) {
            return { rowCount: 1, rows: [{ id: ROOM_A01, status: roomStatus }] }
          }
          if (sql.includes("lease_status='ACTIVE' AND id<>")) {
            return hasOtherActive ? { rowCount: 1, rows: [{ id: 'other-tenant' }] } : { rowCount: 0, rows: [] }
          }
          if (sql.includes('UPDATE tenants SET')) {
            return { rowCount: 1, rows: [{ ...currentTenant, lease_status: 'ENDED' }] }
          }
          if (sql.includes("UPDATE rooms SET status='AVAILABLE'")) {
            roomStatus = 'AVAILABLE'
            return { rowCount: 1, rows: [] }
          }
          if (sql.includes("UPDATE rooms SET status='OCCUPIED'")) {
            roomStatus = 'OCCUPIED'
            return { rowCount: 1, rows: [] }
          }
          throw new Error(`Unexpected tx query: ${sql}`)
        },
        release() {},
      }
    },
  }

  const app = createApp({ dbPool: mockPool, env: { JWT_SECRET: 'custom-login-secret' } })
  await withServer(app, async (baseUrl) => {
    const unauth = await fetch(`${baseUrl}/api/v1/tenants`)
    assert.equal(unauth.status, 401)

    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    })
    assert.equal(loginRes.status, 200)
    const loginBody = await loginRes.json()
    const token = loginBody.data.token

    const checkoutRes = await fetch(`${baseUrl}/api/v1/tenants/${TENANT_1}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lease_status: 'ENDED' }),
    })
    assert.equal(checkoutRes.status, 200)
    assert.ok(executed.some((q) => q.includes("GREATEST(entry_date, (NOW() AT TIME ZONE 'Asia/Jakarta')::date)")))
    assert.ok(executed.some((q) => q.includes("UPDATE rooms SET status='AVAILABLE'")))

    executed.length = 0
    currentTenant = { id: TENANT_1, room_id: ROOM_A01, lease_status: 'ENDED' }
    roomStatus = 'OCCUPIED'
    hasOtherActive = true

    const staleCheckout = await fetch(`${baseUrl}/api/v1/tenants/${TENANT_1}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lease_status: 'ENDED' }),
    })
    assert.equal(staleCheckout.status, 200)
    assert.ok(!executed.some((q) => q.includes("UPDATE rooms SET status='AVAILABLE'")))

    const reactivateConflict = await fetch(`${baseUrl}/api/v1/tenants/${TENANT_1}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ lease_status: 'ACTIVE' }),
    })
    assert.equal(reactivateConflict.status, 409)
  })
})

test('POST /api/v1/uploads accepts image/video, rejects unsupported MIME, and saves room media', async () => {
  const os = await import('node:os')
  const path = await import('node:path')
  const fs = await import('node:fs/promises')
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kka-uploads-'))
  let insertedParams = null

  const mockPool = {
    async query(sql, params) {
      if (sql.includes('INSERT INTO rooms')) {
        insertedParams = params
        return {
          rowCount: 1,
          rows: [
            {
              id: ROOM_A01,
              room_number: params[0],
              room_type: params[1],
              price_monthly: params[2],
              price_quarterly: params[3],
              status: params[4],
              size_sqm: params[5],
              facilities: JSON.parse(params[6]),
              description: params[7],
              image_url: params[8],
              media: JSON.parse(params[9]),
            },
          ],
        }
      }
      return { rowCount: 0, rows: [] }
    },
  }

  const env = { JWT_SECRET: 'development-secret' }
  const token = signAdmin({ id: ADMIN_1, username: 'admin', name: 'Admin' }, env)
  const app = createApp({ dbPool: mockPool, env, uploadsDir: tmpDir })

  try {
    await withServer(app, async (baseUrl) => {
      const badRes = await fetch(`${baseUrl}/api/v1/uploads`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/svg+xml', Authorization: `Bearer ${token}` },
        body: '<svg></svg>',
      })
      assert.equal(badRes.status, 400)

      const imgRes = await fetch(`${baseUrl}/api/v1/uploads`, {
        method: 'POST',
        headers: { 'Content-Type': 'image/png', Authorization: `Bearer ${token}` },
        body: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      })
      assert.equal(imgRes.status, 201)
      const imgBody = await imgRes.json()
      assert.equal(imgBody.data.type, 'image')
      assert.match(imgBody.data.url, /^\/uploads\/.*\.png$/)

      const vidRes = await fetch(`${baseUrl}/api/v1/uploads`, {
        method: 'POST',
        headers: { 'Content-Type': 'video/mp4', Authorization: `Bearer ${token}` },
        body: Buffer.from([0x00, 0x00, 0x00, 0x18]),
      })
      assert.equal(vidRes.status, 201)
      const vidBody = await vidRes.json()
      assert.equal(vidBody.data.type, 'video')
      assert.match(vidBody.data.url, /^\/uploads\/.*\.mp4$/)

      const served = await fetch(`${baseUrl}${imgBody.data.url}`)
      assert.equal(served.status, 200)

      const roomRes = await fetch(`${baseUrl}/api/v1/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          room_number: 'C-01',
          room_type: 'Deluxe AC',
          price_monthly: 1600000,
          status: 'AVAILABLE',
          size_sqm: '4 × 4 m',
          facilities: ['AC 1 PK'],
          media: [
            { url: imgBody.data.url, type: 'image' },
            { url: vidBody.data.url, type: 'video' },
          ],
        }),
      })
      assert.equal(roomRes.status, 201)
      const roomBody = await roomRes.json()
      assert.equal(roomBody.data.image_url, imgBody.data.url)
      assert.equal(roomBody.data.media.length, 2)
      assert.equal(insertedParams[8], imgBody.data.url)
    })
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true })
  }
})

test('DELETE /api/v1/rooms/:id blocks ACTIVE tenants or PENDING bookings and allows deleting unoccupied rooms while keeping payments via SET NULL', async () => {
  const executed = []
  let hasPending = true

  const mockPool = {
    async connect() {
      return {
        async query(sql, params) {
          executed.push(sql)
          if (sql.includes('SELECT id, image_url, media FROM rooms WHERE id = $1 FOR UPDATE')) {
            return { rowCount: 1, rows: [{ id: params[0], image_url: null, media: [] }] }
          }
          if (sql.includes("lease_status = 'ACTIVE'")) {
            return { rowCount: 0, rows: [] }
          }
          if (sql.includes("status = 'PENDING'")) {
            return hasPending ? { rowCount: 1, rows: [{ id: BOOKING_1 }] } : { rowCount: 0, rows: [] }
          }
          if (sql.includes('DELETE FROM rooms')) {
            return { rowCount: 1, rows: [{ id: params[0] }] }
          }
          return { rowCount: 0, rows: [] }
        },
        release() {},
      }
    },
  }

  const env = { JWT_SECRET: 'delete-room-secret' }
  const token = signAdmin({ id: ADMIN_1, username: 'admin', name: 'Admin' }, env)
  const app = createApp({ dbPool: mockPool, env })

  await withServer(app, async (baseUrl) => {
    const blockedPending = await fetch(`${baseUrl}/api/v1/rooms/${ROOM_A01}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(blockedPending.status, 409)

    hasPending = false
    const deleted = await fetch(`${baseUrl}/api/v1/rooms/${ROOM_A01}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(deleted.status, 200)
    assert.ok(executed.some((q) => q.includes("DELETE FROM tenants WHERE room_id = $1 AND lease_status <> 'ACTIVE'")))
    assert.ok(executed.some((q) => q.includes("DELETE FROM bookings WHERE room_id = $1 AND status <> 'PENDING'")))
  })
})

test('Validation rejects impossible dates and protocol-relative URLs, 500 hides internal DB text, and login rate-limits', async () => {
  const mockPool = {
    async query(sql) {
      if (sql.includes('FROM rooms WHERE id')) {
        throw new Error('relation "secret_internal_table" does not exist')
      }
      if (sql.includes('FROM admins WHERE username')) {
        return { rowCount: 0, rows: [] }
      }
      return { rowCount: 0, rows: [] }
    },
  }
  const env = { JWT_SECRET: 'security-test-secret' }
  const token = signAdmin({ id: ADMIN_1, username: 'admin', name: 'Admin' }, env)
  const app = createApp({ dbPool: mockPool, env })

  await withServer(app, async (baseUrl) => {
    const badDate = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room_id: ROOM_A01,
        booking_type: 'BOOKING',
        applicant_name: 'Budi Santoso',
        whatsapp_number: '081234567890',
        planned_date: '2099-02-31',
        duration_months: 1,
        promo_source: 'Website',
      }),
    })
    assert.equal(badDate.status, 400)

    const internalError = await fetch(`${baseUrl}/api/v1/rooms/${ROOM_A01}`)
    assert.equal(internalError.status, 500)
    const internalBody = await internalError.json()
    assert.equal(internalBody.message, 'Terjadi kesalahan pada server')
    assert.ok(!internalBody.message.includes('secret_internal_table'))

    const badMediaUrl = await fetch(`${baseUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        room_number: 'Z-01',
        room_type: 'Standard AC',
        price_monthly: 1500000,
        size_sqm: '3 × 4 m',
        image_url: '//evil.example/a.png',
        media: [{ url: '', type: 'image' }],
      }),
    })
    assert.equal(badMediaUrl.status, 400)

    let lastStatus = 0
    for (let attempt = 0; attempt < 11; attempt += 1) {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'wrong' }),
      })
      lastStatus = res.status
    }
    assert.equal(lastStatus, 429)
  })
})
