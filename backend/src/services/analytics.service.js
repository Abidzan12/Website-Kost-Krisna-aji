const CSV_COLUMNS = [
  'room_number',
  'room_type',
  'room_status',
  'price_monthly',
  'booking_code',
  'booking_type',
  'booking_status',
  'promo_source',
  'planned_date',
  'tenant_name',
  'entry_date',
  'due_date',
  'rent_amount',
  'payment_status',
  'lease_status',
]

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return ''
  let text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`
  }
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function rowsToOperationalCsv(rows) {
  const header = CSV_COLUMNS.join(',')
  const body = rows.map((row) => CSV_COLUMNS.map((column) => escapeCsvCell(row[column])).join(','))
  return `\ufeff${[header, ...body].join('\n')}`
}

export async function getAnalyticsSummary(dbPool) {
  const [occupancy, bookings, revenue, channels, monthly] = await Promise.all([
    dbPool.query(
      "SELECT COUNT(*)::int AS total_rooms, COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available_rooms, COUNT(*) FILTER (WHERE status = 'OCCUPIED')::int AS occupied_rooms FROM rooms",
    ),
    dbPool.query(
      "SELECT COUNT(*)::int AS total_bookings, COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_bookings, COUNT(*) FILTER (WHERE status = 'APPROVED')::int AS approved_bookings, COUNT(*) FILTER (WHERE status = 'REJECTED')::int AS rejected_bookings FROM bookings",
    ),
    dbPool.query(
      "SELECT COALESCE(SUM(rent_amount) FILTER (WHERE lease_status = 'ACTIVE'), 0)::int AS active_monthly_revenue, COALESCE(SUM(rent_amount) FILTER (WHERE lease_status = 'ACTIVE' AND payment_status = 'PAID'), 0)::int AS paid_monthly_revenue FROM tenants",
    ),
    dbPool.query(
      'SELECT promo_source, COUNT(*)::int AS total FROM bookings GROUP BY promo_source ORDER BY total DESC',
    ),
    dbPool.query(
      "SELECT TO_CHAR(DATE_TRUNC('month', created_at AT TIME ZONE 'Asia/Jakarta'), 'YYYY-MM') AS month, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'APPROVED')::int AS approved FROM bookings GROUP BY DATE_TRUNC('month', created_at AT TIME ZONE 'Asia/Jakarta') ORDER BY month DESC LIMIT 6",
    ),
  ])

  return {
    ...occupancy.rows[0],
    ...bookings.rows[0],
    ...revenue.rows[0],
    channels: channels.rows,
    monthly: monthly.rows,
  }
}

export async function getOperationalExportRows(dbPool) {
  const result = await dbPool.query(`
    SELECT
      r.room_number,
      r.room_type,
      r.status AS room_status,
      r.price_monthly,
      b.booking_code,
      b.booking_type,
      b.status AS booking_status,
      b.promo_source,
      b.planned_date,
      t.tenant_name,
      t.entry_date,
      t.due_date,
      t.rent_amount,
      t.payment_status,
      t.lease_status
    FROM rooms r
    LEFT JOIN bookings b ON b.room_id = r.id
    LEFT JOIN tenants t ON t.booking_id = b.id
    WHERE b.id IS NOT NULL
       OR NOT EXISTS (SELECT 1 FROM tenants mt WHERE mt.room_id = r.id AND mt.booking_id IS NULL)

    UNION ALL

    SELECT
      r.room_number,
      r.room_type,
      r.status AS room_status,
      r.price_monthly,
      NULL AS booking_code,
      NULL AS booking_type,
      NULL AS booking_status,
      NULL AS promo_source,
      NULL AS planned_date,
      t.tenant_name,
      t.entry_date,
      t.due_date,
      t.rent_amount,
      t.payment_status,
      t.lease_status
    FROM tenants t
    JOIN rooms r ON r.id = t.room_id
    WHERE t.booking_id IS NULL

    ORDER BY room_number, planned_date DESC NULLS LAST, entry_date DESC NULLS LAST
  `)
  return result.rows
}
