import assert from 'node:assert/strict'
import test from 'node:test'
import { addMonthsIso, roomFromApi } from '../src/utils/format.js'
import { buildWhatsAppUrl, normalizeWhatsAppNumber } from '../src/utils/whatsapp.js'

test('addMonthsIso increments calendar month safely including month-end clamping', () => {
  assert.equal(addMonthsIso('2026-11-22', 1), '2026-12-22')
  assert.equal(addMonthsIso('2026-12-15', 1), '2027-01-15')
  assert.equal(addMonthsIso('2026-01-31', 1), '2026-02-28')
  assert.equal(addMonthsIso('2024-01-31', 1), '2024-02-29')
  assert.equal(addMonthsIso('2026-03-31', 1), '2026-04-30')
})

test('roomFromApi maps database fields and provides fallback image & facilities', () => {
  const mapped = roomFromApi({
    id: 'id-1',
    room_number: '1',
    room_type: 'Standard AC',
    price_monthly: 1500000,
    price_quarterly: 4200000,
    size_sqm: '3 × 4 m',
    status: 'AVAILABLE',
    facilities: null,
    image_url: '',
  })
  assert.equal(mapped.number, '1')
  assert.equal(mapped.priceQuarterly, 4200000)
  assert.deepEqual(mapped.features, [])
  assert.ok(mapped.image.startsWith('/assets/plates/'))
})

test('WhatsApp helpers normalize Indonesian phone numbers and build wa.me links', () => {
  assert.equal(normalizeWhatsAppNumber('0812-3456-7890'), '6281234567890')
  assert.equal(normalizeWhatsAppNumber('+62 821 9926 9238'), '6282199269238')
  assert.equal(
    buildWhatsAppUrl('081234567890', 'Halo kost'),
    'https://wa.me/6281234567890?text=Halo%20kost',
  )
})
