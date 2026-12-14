import crypto from 'node:crypto'
import { HttpError } from '../http.js'

export function makeBookingCode(date = new Date()) {
  const jakarta = new Date(date.getTime() + 7 * 3600 * 1000)
  const ym = jakarta.toISOString().slice(0, 7).replace('-', '')
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `KKA-${ym}-${suffix}`
}

export async function createBooking(dbPool, data) {
  const room = await dbPool.query('SELECT id, status FROM rooms WHERE id = $1', [data.room_id])
  if (!room.rowCount) {
    throw new HttpError(404, 'Kamar tidak ditemukan')
  }
  if (room.rows[0].status !== 'AVAILABLE') {
    throw new HttpError(409, 'Kamar tersebut sudah terisi')
  }
  const booking = await dbPool.query(
    `INSERT INTO bookings (booking_code, room_id, booking_type, applicant_name, whatsapp_number, planned_date, duration_months, promo_source, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [
      makeBookingCode(),
      data.room_id,
      data.booking_type,
      data.applicant_name,
      data.whatsapp_number,
      data.planned_date,
      data.duration_months,
      data.promo_source,
      data.notes || null,
    ],
  )
  return booking.rows[0]
}

export async function processBookingDecision(client, bookingId, data) {
  const booking = await client.query(
    'SELECT b.*, r.price_monthly, r.price_quarterly, r.status AS room_status FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.id = $1 FOR UPDATE',
    [bookingId],
  )
  if (!booking.rowCount) return null

  const item = booking.rows[0]
  if (item.status !== 'PENDING') {
    throw new HttpError(409, 'Pengajuan ini sudah diproses')
  }

  if (data.status === 'REJECTED') {
    const rejected = await client.query(
      "UPDATE bookings SET status='REJECTED' WHERE id=$1 RETURNING *",
      [bookingId],
    )
    return rejected.rows[0]
  }

  if (item.booking_type === 'SURVEY') {
    const approvedSurvey = await client.query(
      "UPDATE bookings SET status='APPROVED' WHERE id=$1 RETURNING *",
      [bookingId],
    )
    return approvedSurvey.rows[0]
  }

  if (item.room_status !== 'AVAILABLE') {
    throw new HttpError(409, 'Kamar sudah tidak tersedia')
  }

  const entryDate = data.entry_date || item.planned_date
  const dueDate = data.due_date || null
  const isQuarterlyPackage = item.duration_months === 3 && Boolean(item.price_quarterly)
  const rentAmount = isQuarterlyPackage
    ? Math.round(item.price_quarterly / 3)
    : item.price_monthly
  const dueMonths = isQuarterlyPackage ? 3 : 1
  const approved = await client.query(
    "UPDATE bookings SET status='APPROVED' WHERE id=$1 RETURNING *",
    [bookingId],
  )
  await client.query("UPDATE rooms SET status='OCCUPIED', updated_at=NOW() WHERE id=$1", [
    item.room_id,
  ])
  await client.query(
    `INSERT INTO tenants (room_id, booking_id, tenant_name, whatsapp_number, entry_date, due_date, rent_amount)
     VALUES ($1,$2,$3,$4,$5,COALESCE($6::date, ($5::date + ($8 * INTERVAL '1 month'))::date),$7)`,
    [
      item.room_id,
      item.id,
      item.applicant_name,
      item.whatsapp_number,
      entryDate,
      dueDate,
      rentAmount,
      dueMonths,
    ],
  )
  return approved.rows[0]
}
