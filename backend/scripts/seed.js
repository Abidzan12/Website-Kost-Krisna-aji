import 'dotenv/config'
import bcrypt from 'bcrypt'
import { pool } from '../src/db.js'

if (!pool) throw new Error('DATABASE_URL belum dikonfigurasi')

const daysFromToday = (offsetDays) => {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

const rooms = [
  ['A-01', 'Deluxe AC', 1500000, 'AVAILABLE', '4 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Kamar lapang dengan pencahayaan alami dan ruang penyimpanan lega.'],
  ['A-02', 'Deluxe AC', 1500000, 'OCCUPIED', '4 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Ruang pribadi yang tenang dan sejuk untuk bekerja maupun beristirahat.'],
  ['A-03', 'Deluxe AC', 1500000, 'OCCUPIED', '4 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Kamar sudut dengan sirkulasi udara baik dan akses dekat area parkir.'],
  ['A-04', 'Deluxe AC', 1500000, 'AVAILABLE', '4 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Kamar lantai dasar yang mudah diakses dengan perabot lengkap.'],
  ['A-05', 'Deluxe AC', 1550000, 'OCCUPIED', '4 × 4.5 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Unit Deluxe berukuran lebih luas dengan meja kerja nyaman.'],
  ['B-01', 'Standard AC', 1250000, 'OCCUPIED', '3 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Kamar praktis dengan kebutuhan dasar lengkap untuk keseharian.'],
  ['B-02', 'Standard AC', 1250000, 'AVAILABLE', '3 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Pilihan fungsional dengan suasana tenang dan akses dekat dapur bersama.'],
  ['B-03', 'Standard AC', 1250000, 'OCCUPIED', '3 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Kamar nyaman untuk mahasiswa maupun pekerja di area Sleman.'],
  ['B-04', 'Standard AC', 1250000, 'OCCUPIED', '3 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Kamar menghadap taman dalam dengan suasana teduh.'],
  ['B-05', 'Standard AC', 1250000, 'AVAILABLE', '3 × 4 m', ['AC 1 PK', 'Wi-Fi 100 Mbps', 'TV', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'], 'Unit siap huni dengan koneksi Wi-Fi stabil dan kamar mandi dalam.'],
]

const syntheticBookings = [
  ['KKA-202611-SEED01', 'A-02', 'BOOKING', 'Bagas Pratama (Demo)', '081200000101', -35, 6, 'Instagram', 'APPROVED'],
  ['KKA-202611-SEED02', 'A-03', 'BOOKING', 'Nadia Kusuma (Demo)', '081200000102', -28, 3, 'Website', 'APPROVED'],
  ['KKA-202611-SEED03', 'A-05', 'BOOKING', 'Rizky Mahendra (Demo)', '081200000103', -20, 12, 'TikTok', 'APPROVED'],
  ['KKA-202611-SEED04', 'B-01', 'BOOKING', 'Sinta Maharani (Demo)', '081200000104', -40, 6, 'Mamikos', 'APPROVED'],
  ['KKA-202611-SEED05', 'A-01', 'SURVEY', 'Dimas Saputra (Demo)', '081200000105', 2, 1, 'Facebook', 'PENDING'],
  ['KKA-202611-SEED06', 'B-02', 'BOOKING', 'Putri Rahayu (Demo)', '081200000106', 4, 3, 'Website', 'PENDING'],
  ['KKA-202611-SEED07', 'A-04', 'BOOKING', 'Fajar Nugroho (Demo)', '081200000107', -5, 1, 'Instagram', 'REJECTED'],
]

const syntheticTenants = [
  ['A-02', 'KKA-202611-SEED01', 'Bagas Pratama (Demo)', '081200000101', -35, 18, 1500000, 'PAID', 'ACTIVE'],
  ['A-03', 'KKA-202611-SEED02', 'Nadia Kusuma (Demo)', '081200000102', -28, 3, 1500000, 'DUE_SOON', 'ACTIVE'],
  ['A-05', 'KKA-202611-SEED03', 'Rizky Mahendra (Demo)', '081200000103', -20, 10, 1550000, 'PAID', 'ACTIVE'],
  ['B-01', 'KKA-202611-SEED04', 'Sinta Maharani (Demo)', '081200000104', -40, -3, 1250000, 'OVERDUE', 'ACTIVE'],
  ['B-03', null, 'Hendra Wijaya (Demo)', '081200000108', -25, 5, 1250000, 'DUE_SOON', 'ACTIVE'],
  ['B-04', null, 'Larasati Dewi (Demo)', '081200000109', -60, -1, 1250000, 'OVERDUE', 'ACTIVE'],
]

const run = async () => {
  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'admin123', 10)
  await pool.query(
    `INSERT INTO admins (username, password_hash, name)
     VALUES ('admin', $1, 'Pengelola Kost Krisna Aji')
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name`,
    [passwordHash],
  )

  const roomIdsByNumber = new Map()
  for (const room of rooms) {
    const inserted = await pool.query(
      `INSERT INTO rooms (room_number, room_type, price_monthly, status, size_sqm, facilities, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (room_number) DO UPDATE SET
         room_type = EXCLUDED.room_type,
         price_monthly = EXCLUDED.price_monthly,
         size_sqm = EXCLUDED.size_sqm,
         facilities = EXCLUDED.facilities,
         description = EXCLUDED.description
       RETURNING id, room_number`,
      [room[0], room[1], room[2], room[3], room[4], JSON.stringify(room[5]), room[6]],
    )
    roomIdsByNumber.set(inserted.rows[0].room_number, inserted.rows[0].id)
  }

  const bookingIdsByCode = new Map()
  for (const booking of syntheticBookings) {
    const roomId = roomIdsByNumber.get(booking[1])
    if (!roomId) continue
    const inserted = await pool.query(
      `INSERT INTO bookings (booking_code, room_id, booking_type, applicant_name, whatsapp_number, planned_date, duration_months, promo_source, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (booking_code) DO UPDATE SET status = bookings.status
       RETURNING id, booking_code`,
      [
        booking[0],
        roomId,
        booking[2],
        booking[3],
        booking[4],
        daysFromToday(booking[5]),
        booking[6],
        booking[7],
        booking[8],
      ],
    )
    bookingIdsByCode.set(inserted.rows[0].booking_code, inserted.rows[0].id)
  }

  for (const tenant of syntheticTenants) {
    const roomId = roomIdsByNumber.get(tenant[0])
    if (!roomId) continue
    const existing = await pool.query(
      'SELECT id FROM tenants WHERE room_id = $1 AND tenant_name = $2 LIMIT 1',
      [roomId, tenant[2]],
    )
    if (existing.rowCount) continue
    const bookingId = tenant[1] ? bookingIdsByCode.get(tenant[1]) || null : null
    await pool.query(
      `INSERT INTO tenants (room_id, booking_id, tenant_name, whatsapp_number, entry_date, due_date, rent_amount, payment_status, lease_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        roomId,
        bookingId,
        tenant[2],
        tenant[3],
        daysFromToday(tenant[4]),
        daysFromToday(tenant[5]),
        tenant[6],
        tenant[7],
        tenant[8],
      ],
    )
  }

  console.log('Seed selesai (10 kamar, 7 booking sintetis, 6 penyewa sintetis). Login demo: admin / admin123')
  await pool.end()
}

run().catch(async (error) => {
  console.error(error)
  await pool.end()
  process.exit(1)
})
