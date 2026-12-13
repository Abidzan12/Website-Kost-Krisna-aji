import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcrypt'
import { pool, withTransaction } from '../src/db.js'

if (!pool) throw new Error('DATABASE_URL belum dikonfigurasi')

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.resolve(__dirname, '../database/data')

const DEFAULT_FACILITIES = [
  'AC 1 PK',
  'Wi-Fi 100 Mbps',
  'TV',
  'Double bed',
  'Kamar mandi dalam',
  'Meja & lemari',
]

const PROMO_SOURCE_MAP = {
  'google maps': 'Google Maps',
  'lewat depan kos': 'Lewat Depan Kos',
  'media sosial': 'Media Sosial',
  teman: 'Teman',
  website: 'Website',
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  mamikos: 'Mamikos',
  lainnya: 'Lainnya',
}

const PAYMENT_STATUS_MAP = {
  'lunas tepat waktu': 'PAID_ON_TIME',
  'lunas terlambat': 'PAID_LATE',
  'belum jatuh tempo': 'UNPAID',
}

const ROOM_TYPE_MAP = {
  standar: 'Standard AC',
}

const LEGACY_DEMO_ROOMS = ['A-01', 'A-02', 'A-03', 'A-04', 'A-05', 'B-01', 'B-02', 'B-03', 'B-04', 'B-05']

function parseCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')
  const rows = []
  let currentRow = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    const next = raw[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentField += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      currentRow.push(currentField.trim())
      currentField = ''
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField.trim())
      rows.push(currentRow)
      currentRow = []
      currentField = ''
      i += 1
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField.trim())
      rows.push(currentRow)
      currentRow = []
      currentField = ''
    } else {
      currentField += ch
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim())
    rows.push(currentRow)
  }

  const nonEmptyRows = rows.filter((row) => row.some((cell) => cell !== ''))
  if (nonEmptyRows.length === 0) return []

  const headers = nonEmptyRows[0]
  return nonEmptyRows.slice(1).map((values) => {
    const record = {}
    headers.forEach((header, idx) => {
      record[header] = values[idx] ?? ''
    })
    return record
  })
}

function assertIsoDate(value, fieldName, rowId) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Format tanggal tidak valid pada ${fieldName} (${rowId}): "${value}"`)
  }
  return value
}

function jakartaDateOffset(offsetDays = 0) {
  const now = new Date(Date.now() + 7 * 3600 * 1000)
  now.setUTCDate(now.getUTCDate() + offsetDays)
  return now.toISOString().slice(0, 10)
}

function deriveTenantPaymentStatus(latestBill, todayIso, dueSoonLimitIso) {
  if (!latestBill) return 'PAID'
  const mapped = PAYMENT_STATUS_MAP[latestBill.status.toLowerCase()]
  if (mapped === 'PAID_ON_TIME' || mapped === 'PAID_LATE') return 'PAID'
  if (latestBill.jatuh_tempo < todayIso) return 'OVERDUE'
  if (latestBill.jatuh_tempo <= dueSoonLimitIso) return 'DUE_SOON'
  return 'PAID'
}

const run = async () => {
  const kamarRows = parseCsv(path.join(DATA_DIR, 'kamar.csv'))
  const sewaRows = parseCsv(path.join(DATA_DIR, 'sewa.csv'))
  const pembayaranRows = parseCsv(path.join(DATA_DIR, 'pembayaran.csv'))

  const todayIso = jakartaDateOffset(0)
  const dueSoonLimitIso = jakartaDateOffset(7)

  const activeRooms = new Set(
    sewaRows.filter((row) => !row.tanggal_keluar).map((row) => String(row.nomor_kamar)),
  )

  const billsBySewa = new Map()
  for (const bill of pembayaranRows) {
    const list = billsBySewa.get(bill.id_sewa) || []
    list.push(bill)
    billsBySewa.set(bill.id_sewa, list)
  }
  for (const list of billsBySewa.values()) {
    list.sort((a, b) => a.jatuh_tempo.localeCompare(b.jatuh_tempo))
  }

  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'admin123', 10)

  const summary = await withTransaction(async (client) => {
    // 1. Pertahankan akun admin demo
    await client.query(
      `INSERT INTO admins (username, password_hash, name)
       VALUES ('admin', $1, 'Pengelola Kost Krisna Aji')
       ON CONFLICT (username) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         name = EXCLUDED.name`,
      [passwordHash],
    )

    // 2. Bersihkan data seed demo lama agar tidak bentrok dengan dataset CSV
    await client.query(`DELETE FROM tenants WHERE tenant_name LIKE '%(Demo)%'`)
    await client.query(`DELETE FROM bookings WHERE booking_code LIKE 'KKA-202611-SEED%'`)
    await client.query(
      `DELETE FROM rooms r
       WHERE r.room_number = ANY($1::text[])
         AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.room_id = r.id)
         AND NOT EXISTS (SELECT 1 FROM tenants t WHERE t.room_id = r.id)`,
      [LEGACY_DEMO_ROOMS],
    )

    // 3. Seed tabel rooms dari kamar.csv
    const roomMetaByNumber = new Map()
    for (const row of kamarRows) {
      const roomNumber = String(row.nomor_kamar)
      const roomType = ROOM_TYPE_MAP[row.tipe.toLowerCase()] || row.tipe
      const priceMonthly = Number.parseInt(row.tarif_bulanan, 10)
      const priceQuarterly = row.tarif_per_3_bulan
        ? Number.parseInt(row.tarif_per_3_bulan, 10)
        : null
      const status = activeRooms.has(roomNumber) ? 'OCCUPIED' : 'AVAILABLE'
      const description = `Kamar ${roomNumber} (${roomType}) siap huni dengan fasilitas lengkap di Kost Krisna Aji.`

      const inserted = await client.query(
        `INSERT INTO rooms (room_number, room_type, price_monthly, price_quarterly, status, size_sqm, facilities, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (room_number) DO UPDATE SET
           room_type = EXCLUDED.room_type,
           price_monthly = EXCLUDED.price_monthly,
           price_quarterly = EXCLUDED.price_quarterly,
           status = EXCLUDED.status,
           size_sqm = EXCLUDED.size_sqm,
           facilities = EXCLUDED.facilities,
           description = EXCLUDED.description,
           updated_at = NOW()
         RETURNING id, room_number, price_monthly, price_quarterly`,
        [
          roomNumber,
          roomType,
          priceMonthly,
          priceQuarterly,
          status,
          '3 × 4 m',
          JSON.stringify(DEFAULT_FACILITIES),
          description,
        ],
      )
      roomMetaByNumber.set(roomNumber, inserted.rows[0])
    }

    // 4. Seed tabel bookings & tenants dari sewa.csv
    const bookingIdBySewa = new Map()
    const tenantIdBySewa = new Map()

    for (let idx = 0; idx < sewaRows.length; idx += 1) {
      const row = sewaRows[idx]
      const roomMeta = roomMetaByNumber.get(String(row.nomor_kamar))
      if (!roomMeta) {
        throw new Error(`Nomor kamar "${row.nomor_kamar}" pada sewa ${row.id_sewa} tidak ditemukan di kamar.csv`)
      }

      const entryDate = assertIsoDate(row.tanggal_masuk, 'tanggal_masuk', row.id_sewa)
      const exitDate = row.tanggal_keluar
        ? assertIsoDate(row.tanggal_keluar, 'tanggal_keluar', row.id_sewa)
        : null
      const durationMonths = Number.parseInt(row.paket_bulan, 10)
      const promoSource = PROMO_SOURCE_MAP[row.kanal_promosi.toLowerCase()] || 'Lainnya'
      const tenantName = `Penyewa ${row.id_penyewa}`
      const whatsappNumber = `08120000${String(idx + 1).padStart(4, '0')}`
      const createdAt = `${entryDate}T08:00:00+07:00`
      const notes = `Sumber: ${row.sumber} | Paket ${durationMonths} bulan`

      const bookingRes = await client.query(
        `INSERT INTO bookings (
           booking_code, room_id, booking_type, applicant_name, whatsapp_number,
           planned_date, duration_months, promo_source, notes, status, created_at
         )
         VALUES ($1, $2, 'BOOKING', $3, $4, $5, $6, $7, $8, 'APPROVED', $9)
         ON CONFLICT (booking_code) DO UPDATE SET
           room_id = EXCLUDED.room_id,
           applicant_name = EXCLUDED.applicant_name,
           whatsapp_number = EXCLUDED.whatsapp_number,
           planned_date = EXCLUDED.planned_date,
           duration_months = EXCLUDED.duration_months,
           promo_source = EXCLUDED.promo_source,
           notes = EXCLUDED.notes,
           status = EXCLUDED.status,
           created_at = EXCLUDED.created_at
         RETURNING id`,
        [
          row.id_sewa,
          roomMeta.id,
          tenantName,
          whatsappNumber,
          entryDate,
          durationMonths,
          promoSource,
          notes,
          createdAt,
        ],
      )
      const bookingId = bookingRes.rows[0].id
      bookingIdBySewa.set(row.id_sewa, bookingId)

      const sewaBills = billsBySewa.get(row.id_sewa) || []
      const latestBill = sewaBills[sewaBills.length - 1]
      const dueDate = latestBill
        ? assertIsoDate(latestBill.jatuh_tempo, 'jatuh_tempo', latestBill.id_tagihan)
        : exitDate || entryDate

      // Normalisasi bulanan: paket 3 bulan = tarif_per_3_bulan / 3 (1.400.000), paket 1 bulan = 1.500.000
      const rentAmount =
        durationMonths === 3 && roomMeta.price_quarterly
          ? Math.round(roomMeta.price_quarterly / 3)
          : roomMeta.price_monthly
      const leaseStatus = exitDate ? 'ENDED' : 'ACTIVE'
      const paymentStatus = deriveTenantPaymentStatus(latestBill, todayIso, dueSoonLimitIso)

      const existingTenant = await client.query(
        'SELECT id FROM tenants WHERE booking_id = $1 LIMIT 1',
        [bookingId],
      )

      let tenantId
      if (existingTenant.rowCount > 0) {
        const updated = await client.query(
          `UPDATE tenants
           SET room_id = $1,
               tenant_name = $2,
               whatsapp_number = $3,
               entry_date = $4,
               due_date = $5,
               exit_date = $6,
               rent_amount = $7,
               payment_status = $8,
               lease_status = $9,
               updated_at = NOW()
           WHERE id = $10
           RETURNING id`,
          [
            roomMeta.id,
            tenantName,
            whatsappNumber,
            entryDate,
            dueDate,
            exitDate,
            rentAmount,
            paymentStatus,
            leaseStatus,
            existingTenant.rows[0].id,
          ],
        )
        tenantId = updated.rows[0].id
      } else {
        const inserted = await client.query(
          `INSERT INTO tenants (
             room_id, booking_id, tenant_name, whatsapp_number,
             entry_date, due_date, exit_date, rent_amount, payment_status, lease_status
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING id`,
          [
            roomMeta.id,
            bookingId,
            tenantName,
            whatsappNumber,
            entryDate,
            dueDate,
            exitDate,
            rentAmount,
            paymentStatus,
            leaseStatus,
          ],
        )
        tenantId = inserted.rows[0].id
      }
      tenantIdBySewa.set(row.id_sewa, tenantId)
    }

    // 5. Seed tabel payments dari pembayaran.csv
    for (const bill of pembayaranRows) {
      const tenantId = tenantIdBySewa.get(bill.id_sewa)
      const bookingId = bookingIdBySewa.get(bill.id_sewa)
      if (!tenantId) {
        throw new Error(`id_sewa "${bill.id_sewa}" pada tagihan ${bill.id_tagihan} tidak ditemukan di sewa.csv`)
      }

      const dueDate = assertIsoDate(bill.jatuh_tempo, 'jatuh_tempo', bill.id_tagihan)
      const paidDate = bill.tanggal_bayar
        ? assertIsoDate(bill.tanggal_bayar, 'tanggal_bayar', bill.id_tagihan)
        : null
      const amount = Number.parseInt(bill.nominal, 10)
      const status = PAYMENT_STATUS_MAP[bill.status.toLowerCase()]
      if (!status) {
        throw new Error(`Status pembayaran tidak dikenal pada ${bill.id_tagihan}: "${bill.status}"`)
      }
      const createdAt = `${paidDate || dueDate}T09:00:00+07:00`

      await client.query(
        `INSERT INTO payments (bill_code, tenant_id, booking_id, due_date, paid_date, amount, status, source, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (bill_code) DO UPDATE SET
           tenant_id = EXCLUDED.tenant_id,
           booking_id = EXCLUDED.booking_id,
           due_date = EXCLUDED.due_date,
           paid_date = EXCLUDED.paid_date,
           amount = EXCLUDED.amount,
           status = EXCLUDED.status,
           source = EXCLUDED.source,
           created_at = EXCLUDED.created_at`,
        [
          bill.id_tagihan,
          tenantId,
          bookingId || null,
          dueDate,
          paidDate,
          amount,
          status,
          bill.sumber || 'sintetis',
          createdAt,
        ],
      )
    }

    return {
      rooms: kamarRows.length,
      occupiedRooms: activeRooms.size,
      bookings: sewaRows.length,
      tenants: sewaRows.length,
      activeTenants: activeRooms.size,
      payments: pembayaranRows.length,
    }
  })

  console.log(
    `Seed selesai (${summary.rooms} kamar [${summary.occupiedRooms} terisi], ${summary.bookings} booking/sewa, ${summary.tenants} penyewa [${summary.activeTenants} aktif], ${summary.payments} pembayaran). Login demo: admin / admin123`,
  )
  await pool.end()
}

run().catch(async (error) => {
  console.error('Seed gagal:', error)
  await pool.end()
  process.exit(1)
})
