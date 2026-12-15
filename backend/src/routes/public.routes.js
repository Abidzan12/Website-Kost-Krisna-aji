import express from 'express'
import { database, failure, rateLimit, success } from '../http.js'
import { createBooking } from '../services/booking.service.js'
import { processChatMessage } from '../services/chat.service.js'
import { schemas, validate } from '../validation.js'

export function createPublicRouter({ dbPool, env, httpClient }) {
  const router = express.Router()

  router.get('/health', (_request, response) =>
    success(response, 'Backend aktif', {
      service: 'backend',
      database: Boolean(dbPool),
      ai_mock_mode: String(env.AI_MOCK_MODE).toLowerCase() === 'true',
    }),
  )

  router.get(
    '/rooms',
    validate(schemas.roomQuery, 'query'),
    database(dbPool, async (request, response) => {
      const query = request.validatedQuery
      const values = []
      const conditions = []
      if (query.status) {
        values.push(query.status)
        conditions.push(`status = $${values.length}`)
      }
      if (query.search) {
        values.push(`%${query.search}%`)
        conditions.push(`(room_number ILIKE $${values.length} OR room_type ILIKE $${values.length})`)
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
      const [result, summary] = await Promise.all([
        dbPool.query(
          `SELECT * FROM rooms ${where} ORDER BY CASE WHEN room_number ~ '^[0-9]+$' THEN room_number::int ELSE 2147483647 END, room_number`,
          values,
        ),
        dbPool.query(
          "SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available, COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS occupied FROM rooms",
        ),
      ])
      success(response, 'Daftar kamar berhasil dimuat', {
        rooms: result.rows,
        summary: summary.rows[0],
      })
    }),
  )

  router.get(
    '/rooms/:id',
    validate(schemas.roomId, 'params'),
    database(dbPool, async (request, response) => {
      const result = await dbPool.query('SELECT * FROM rooms WHERE id = $1', [request.params.id])
      if (!result.rowCount) return failure(response, 'Kamar tidak ditemukan', 404)
      success(response, 'Detail kamar berhasil dimuat', result.rows[0])
    }),
  )

  const bookingLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Terlalu banyak pengajuan dalam waktu singkat. Coba lagi beberapa menit lagi',
  })
  const chatLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 40,
    message: 'Terlalu banyak pesan chat. Tunggu sebentar lalu coba lagi',
  })

  router.post(
    '/bookings',
    bookingLimiter,
    validate(schemas.booking),
    database(dbPool, async (request, response) => {
      const booking = await createBooking(dbPool, request.body)
      success(response, 'Pengajuan berhasil dikirim', booking, 201)
    }),
  )

  router.post('/chat', chatLimiter, validate(schemas.chat), async (request, response, next) => {
    try {
      const result = await processChatMessage({
        sessionId: request.body.session_id,
        message: request.body.message,
        dbPool,
        env,
        httpClient,
      })
      success(response, 'Pesan berhasil diproses', result)
    } catch (error) {
      next(error)
    }
  })

  return router
}
