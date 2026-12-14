import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import bcrypt from 'bcrypt'
import express from 'express'
import { createRequireAuth, signAdmin } from '../auth.js'
import { withTransaction } from '../db.js'
import { HttpError, database, failure, rateLimit, success } from '../http.js'
import {
  getAnalyticsSummary,
  getOperationalExportRows,
  rowsToOperationalCsv,
} from '../services/analytics.service.js'
import { processBookingDecision } from '../services/booking.service.js'
import { schemas, validate } from '../validation.js'

const ALLOWED_MEDIA = {
  'image/jpeg': { ext: 'jpg', type: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/png': { ext: 'png', type: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/webp': { ext: 'webp', type: 'image', maxBytes: 10 * 1024 * 1024 },
  'image/gif': { ext: 'gif', type: 'image', maxBytes: 10 * 1024 * 1024 },
  'video/mp4': { ext: 'mp4', type: 'video', maxBytes: 30 * 1024 * 1024 },
  'video/webm': { ext: 'webm', type: 'video', maxBytes: 30 * 1024 * 1024 },
  'video/quicktime': { ext: 'mov', type: 'video', maxBytes: 30 * 1024 * 1024 },
}

async function removeUploadedFiles(uploadsDir, room) {
  const urls = new Set()
  if (typeof room?.image_url === 'string') urls.add(room.image_url)
  if (Array.isArray(room?.media)) {
    for (const item of room.media) {
      if (typeof item?.url === 'string') urls.add(item.url)
    }
  }
  for (const url of urls) {
    if (!url.startsWith('/uploads/')) continue
    const filename = path.basename(url)
    if (!filename || filename === '.' || filename === '..') continue
    try {
      await fs.unlink(path.join(uploadsDir, filename))
    } catch (error) {
      if (error?.code !== 'ENOENT') console.error('Gagal menghapus file media:', error.message)
    }
  }
}

export function createAdminRouter({ dbPool, env, uploadsDir }) {
  const router = express.Router()
  const requireAuth = createRequireAuth(env)
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Terlalu banyak percobaan login. Coba lagi 15 menit lagi',
  })

  router.post(
    '/uploads',
    requireAuth,
    express.raw({ type: '*/*', limit: '32mb' }),
    async (request, response, next) => {
      try {
        const mime = String(request.headers['content-type'] || '')
          .split(';')[0]
          .trim()
          .toLowerCase()
        const spec = ALLOWED_MEDIA[mime]
        if (!spec) {
          return failure(
            response,
            'Format file tidak didukung. Gunakan foto (JPG, PNG, WebP, GIF) atau video (MP4, WebM, MOV)',
            400,
          )
        }
        const buffer = request.body
        if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
          return failure(response, 'File kosong atau gagal dibaca', 400)
        }
        if (buffer.length > spec.maxBytes) {
          const limitMb = Math.round(spec.maxBytes / (1024 * 1024))
          return failure(response, `Ukuran file melebihi batas maksimal ${limitMb} MB`, 400)
        }
        await fs.mkdir(uploadsDir, { recursive: true })
        const filename = `${crypto.randomUUID()}.${spec.ext}`
        await fs.writeFile(path.join(uploadsDir, filename), buffer)
        success(
          response,
          'Media berhasil diunggah',
          {
            url: `/uploads/${filename}`,
            type: spec.type,
            mime_type: mime,
            size: buffer.length,
          },
          201,
        )
      } catch (error) {
        next(error)
      }
    },
  )

  router.post(
    '/auth/login',
    loginLimiter,
    validate(schemas.login),
    database(dbPool, async (request, response) => {
      const result = await dbPool.query(
        'SELECT id, username, name, password_hash FROM admins WHERE username = $1',
        [request.body.username],
      )
      if (
        !result.rowCount ||
        !(await bcrypt.compare(request.body.password, result.rows[0].password_hash))
      ) {
        return failure(response, 'Username atau password salah', 401)
      }
      const admin = result.rows[0]
      success(response, 'Login berhasil', {
        token: signAdmin(admin, env),
        admin: { id: admin.id, username: admin.username, name: admin.name },
      })
    }),
  )

  router.get(
    '/dashboard/summary',
    requireAuth,
    database(dbPool, async (_request, response) => {
      const [rooms, bookings, dueTenants, recentBookings, channels] = await Promise.all([
        dbPool.query(
          "SELECT COUNT(*)::int AS total_rooms, COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available_rooms, COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS occupied_rooms FROM rooms",
        ),
        dbPool.query(
          "SELECT COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_bookings FROM bookings",
        ),
        dbPool.query(
          "SELECT t.*, r.room_number, ((NOW() AT TIME ZONE 'Asia/Jakarta')::date - t.due_date) AS days_overdue FROM tenants t JOIN rooms r ON r.id = t.room_id WHERE t.lease_status = 'ACTIVE' AND t.due_date <= (NOW() AT TIME ZONE 'Asia/Jakarta')::date + INTERVAL '14 days' ORDER BY t.due_date LIMIT 10",
        ),
        dbPool.query(
          'SELECT b.*, r.room_number, r.price_monthly FROM bookings b JOIN rooms r ON r.id = b.room_id ORDER BY b.created_at DESC LIMIT 8',
        ),
        dbPool.query(
          'SELECT promo_source, COUNT(*)::int AS total FROM bookings GROUP BY promo_source ORDER BY total DESC',
        ),
      ])
      success(response, 'Ringkasan dashboard berhasil dimuat', {
        ...rooms.rows[0],
        ...bookings.rows[0],
        due_tenants: dueTenants.rows,
        recent_bookings: recentBookings.rows,
        channels: channels.rows,
      })
    }),
  )

  router.post(
    '/rooms',
    requireAuth,
    validate(schemas.room),
    database(dbPool, async (request, response) => {
      const data = request.body
      const media = Array.isArray(data.media) ? data.media : []
      const coverImage = media.find((item) => item.type === 'image')?.url || data.image_url || null
      const result = await dbPool.query(
        'INSERT INTO rooms (room_number, room_type, price_monthly, price_quarterly, status, size_sqm, facilities, description, image_url, media) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',
        [
          data.room_number,
          data.room_type,
          data.price_monthly,
          data.price_quarterly ?? null,
          data.status,
          data.size_sqm,
          JSON.stringify(data.facilities),
          data.description || null,
          coverImage,
          JSON.stringify(media),
        ],
      )
      success(response, 'Kamar berhasil ditambahkan', result.rows[0], 201)
    }),
  )

  router.put(
    '/rooms/:id',
    requireAuth,
    validate(schemas.roomId, 'params'),
    validate(schemas.room),
    database(dbPool, async (request, response) => {
      const data = request.body
      const media = Array.isArray(data.media) ? data.media : []
      const coverImage = media.find((item) => item.type === 'image')?.url || data.image_url || null
      const updated = await withTransaction(async (client) => {
        const existing = await client.query(
          'SELECT id, status, price_quarterly FROM rooms WHERE id = $1 FOR UPDATE',
          [request.params.id],
        )
        if (!existing.rowCount) return null
        if (data.status === 'AVAILABLE') {
          const activeTenant = await client.query(
            "SELECT id FROM tenants WHERE room_id = $1 AND lease_status = 'ACTIVE' LIMIT 1",
            [request.params.id],
          )
          if (activeTenant.rowCount) {
            throw new HttpError(
              409,
              'Kamar masih ditempati penyewa aktif. Selesaikan sewa penyewa terlebih dahulu',
            )
          }
        }
        const priceQuarterly =
          data.price_quarterly === undefined
            ? existing.rows[0].price_quarterly
            : data.price_quarterly
        const result = await client.query(
          'UPDATE rooms SET room_number=$1, room_type=$2, price_monthly=$3, price_quarterly=$4, status=$5, size_sqm=$6, facilities=$7, description=$8, image_url=$9, media=$10, updated_at=NOW() WHERE id=$11 RETURNING *',
          [
            data.room_number,
            data.room_type,
            data.price_monthly,
            priceQuarterly,
            data.status,
            data.size_sqm,
            JSON.stringify(data.facilities),
            data.description || null,
            coverImage,
            JSON.stringify(media),
            request.params.id,
          ],
        )
        return result.rows[0]
      }, dbPool)

      if (!updated) return failure(response, 'Kamar tidak ditemukan', 404)
      success(response, 'Kamar berhasil diperbarui', updated)
    }),
  )

  router.delete(
    '/rooms/:id',
    requireAuth,
    validate(schemas.roomId, 'params'),
    database(dbPool, async (request, response) => {
      const deleted = await withTransaction(async (client) => {
        const existing = await client.query(
          'SELECT id, image_url, media FROM rooms WHERE id = $1 FOR UPDATE',
          [request.params.id],
        )
        if (!existing.rowCount) return null

        const [activeTenant, pendingBooking, paymentHistory] = await Promise.all([
          client.query(
            "SELECT id FROM tenants WHERE room_id = $1 AND lease_status = 'ACTIVE' LIMIT 1",
            [request.params.id],
          ),
          client.query(
            "SELECT id FROM bookings WHERE room_id = $1 AND status = 'PENDING' LIMIT 1",
            [request.params.id],
          ),
          client.query(
            'SELECT p.id FROM payments p JOIN tenants t ON t.id = p.tenant_id WHERE t.room_id = $1 LIMIT 1',
            [request.params.id],
          ),
        ])

        if (activeTenant.rowCount) {
          throw new HttpError(409, 'Kamar tidak dapat dihapus karena masih memiliki penyewa aktif')
        }
        if (pendingBooking.rowCount) {
          throw new HttpError(
            409,
            'Kamar tidak dapat dihapus karena masih memiliki pengajuan booking yang menunggu konfirmasi',
          )
        }
        if (paymentHistory.rowCount) {
          throw new HttpError(
            409,
            'Kamar tidak dapat dihapus karena masih memiliki riwayat pembayaran',
          )
        }

        await client.query("DELETE FROM tenants WHERE room_id = $1 AND lease_status <> 'ACTIVE'", [
          request.params.id,
        ])
        await client.query("DELETE FROM bookings WHERE room_id = $1 AND status <> 'PENDING'", [
          request.params.id,
        ])

        const removed = await client.query('DELETE FROM rooms WHERE id = $1 RETURNING id', [
          request.params.id,
        ])
        return { ...removed.rows[0], image_url: existing.rows[0].image_url, media: existing.rows[0].media }
      }, dbPool)

      if (!deleted) return failure(response, 'Kamar tidak ditemukan', 404)
      await removeUploadedFiles(uploadsDir, deleted)
      success(response, 'Kamar berhasil dihapus', { id: deleted.id })
    }),
  )

  router.get(
    '/bookings',
    requireAuth,
    validate(schemas.bookingQuery, 'query'),
    database(dbPool, async (request, response) => {
      const status = request.validatedQuery.status
      const values = status ? [status] : []
      const result = await dbPool.query(
        `SELECT b.*, r.room_number, r.price_monthly FROM bookings b JOIN rooms r ON r.id = b.room_id ${status ? 'WHERE b.status = $1' : ''} ORDER BY b.created_at DESC`,
        values,
      )
      success(response, 'Daftar pengajuan berhasil dimuat', result.rows)
    }),
  )

  router.patch(
    '/bookings/:id/status',
    requireAuth,
    validate(schemas.roomId, 'params'),
    validate(schemas.bookingStatus),
    database(dbPool, async (request, response) => {
      const result = await withTransaction(
        (client) => processBookingDecision(client, request.params.id, request.body),
        dbPool,
      )
      if (!result) return failure(response, 'Pengajuan tidak ditemukan', 404)
      success(
        response,
        `Pengajuan berhasil ${request.body.status === 'APPROVED' ? 'disetujui' : 'ditolak'}`,
        result,
      )
    }),
  )

  router.get(
    '/tenants',
    requireAuth,
    validate(schemas.tenantQuery, 'query'),
    database(dbPool, async (request, response) => {
      const values = request.validatedQuery.lease_status
        ? [request.validatedQuery.lease_status]
        : []
      const result = await dbPool.query(
        `SELECT t.*, r.room_number, r.price_monthly, b.booking_code, (t.due_date - (NOW() AT TIME ZONE 'Asia/Jakarta')::date)::int AS days_until_due FROM tenants t JOIN rooms r ON r.id = t.room_id LEFT JOIN bookings b ON b.id = t.booking_id ${values.length ? 'WHERE t.lease_status = $1' : ''} ORDER BY t.due_date`,
        values,
      )
      success(response, 'Daftar penyewa berhasil dimuat', result.rows)
    }),
  )

  router.post(
    '/tenants',
    requireAuth,
    validate(schemas.tenant),
    database(dbPool, async (request, response) => {
      const data = request.body
      const result = await withTransaction(async (client) => {
        const room = await client.query('SELECT id, status FROM rooms WHERE id=$1 FOR UPDATE', [
          data.room_id,
        ])
        if (!room.rowCount) throw new HttpError(404, 'Kamar tidak ditemukan')
        if (room.rows[0].status === 'OCCUPIED') throw new HttpError(409, 'Kamar sudah terisi')
        const tenant = await client.query(
          'INSERT INTO tenants (room_id, tenant_name, whatsapp_number, entry_date, due_date, rent_amount, payment_status) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
          [
            data.room_id,
            data.tenant_name,
            data.whatsapp_number,
            data.entry_date,
            data.due_date,
            data.rent_amount,
            data.payment_status,
          ],
        )
        await client.query("UPDATE rooms SET status='OCCUPIED', updated_at=NOW() WHERE id=$1", [
          data.room_id,
        ])
        return tenant.rows[0]
      }, dbPool)
      success(response, 'Penyewa berhasil ditambahkan', result, 201)
    }),
  )

  router.patch(
    '/tenants/:id',
    requireAuth,
    validate(schemas.roomId, 'params'),
    validate(schemas.tenantUpdate),
    database(dbPool, async (request, response) => {
      const data = request.body
      const result = await withTransaction(async (client) => {
        const tenant = await client.query('SELECT * FROM tenants WHERE id=$1 FOR UPDATE', [
          request.params.id,
        ])
        if (!tenant.rowCount) return null
        const current = tenant.rows[0]
        const room = await client.query('SELECT id, status FROM rooms WHERE id=$1 FOR UPDATE', [
          current.room_id,
        ])

        const becomingEnded = data.lease_status === 'ENDED' && current.lease_status === 'ACTIVE'
        const becomingActive = data.lease_status === 'ACTIVE' && current.lease_status !== 'ACTIVE'

        if (becomingActive) {
          const otherActive = await client.query(
            "SELECT id FROM tenants WHERE room_id=$1 AND lease_status='ACTIVE' AND id<>$2 LIMIT 1",
            [current.room_id, current.id],
          )
          if (otherActive.rowCount || room.rows[0]?.status === 'OCCUPIED') {
            throw new HttpError(409, 'Kamar masih ditempati penyewa aktif lain')
          }
        }

        const fields = Object.keys(data)
        const values = fields.map((field) => data[field])
        const assignments = fields.map((field, index) => `${field}=$${index + 1}`)
        if (becomingEnded) {
          assignments.push("exit_date=COALESCE(exit_date, (NOW() AT TIME ZONE 'Asia/Jakarta')::date)")
        } else if (becomingActive) {
          assignments.push('exit_date=NULL')
        }
        values.push(request.params.id)
        const updated = await client.query(
          `UPDATE tenants SET ${assignments.join(', ')}, updated_at=NOW() WHERE id=$${values.length} RETURNING *`,
          values,
        )
        if (becomingEnded) {
          const otherActive = await client.query(
            "SELECT id FROM tenants WHERE room_id=$1 AND lease_status='ACTIVE' AND id<>$2 LIMIT 1",
            [current.room_id, current.id],
          )
          if (!otherActive.rowCount) {
            await client.query("UPDATE rooms SET status='AVAILABLE', updated_at=NOW() WHERE id=$1", [
              current.room_id,
            ])
          }
        } else if (becomingActive) {
          await client.query("UPDATE rooms SET status='OCCUPIED', updated_at=NOW() WHERE id=$1", [
            current.room_id,
          ])
        }
        return updated.rows[0]
      }, dbPool)
      if (!result) return failure(response, 'Penyewa tidak ditemukan', 404)
      success(
        response,
        data.lease_status === 'ENDED'
          ? 'Sewa berhasil diselesaikan dan kamar tersedia kembali'
          : 'Data penyewa berhasil diperbarui',
        result,
      )
    }),
  )

  router.get(
    '/analytics/summary',
    requireAuth,
    database(dbPool, async (_request, response) => {
      const summary = await getAnalyticsSummary(dbPool)
      success(response, 'Data analytics berhasil dimuat', summary)
    }),
  )

  router.get(
    '/analytics/export-csv',
    requireAuth,
    database(dbPool, async (_request, response) => {
      const rows = await getOperationalExportRows(dbPool)
      const csv = rowsToOperationalCsv(rows)
      response.setHeader('Content-Type', 'text/csv; charset=utf-8')
      response.setHeader(
        'Content-Disposition',
        'attachment; filename="kost-krisna-aji-operasional.csv"',
      )
      response.send(csv)
    }),
  )

  return router
}
