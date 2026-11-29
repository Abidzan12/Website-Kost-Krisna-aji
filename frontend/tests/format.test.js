import assert from 'node:assert/strict'
import test from 'node:test'
import { addMonthsIso, roomFromApi } from '../src/utils/format.js'

test('addMonthsIso increments calendar month safely', () => {
  assert.equal(addMonthsIso('2026-11-22', 1), '2026-12-22')
  assert.equal(addMonthsIso('2026-12-15', 1), '2027-01-15')
})

test('roomFromApi maps database fields and provides fallback image & facilities', () => {
  const mapped = roomFromApi({
    id: 'id-1',
    room_number: 'A-01',
    room_type: 'Deluxe AC',
    price_monthly: 1500000,
    size_sqm: '4 × 4 m',
    status: 'AVAILABLE',
    facilities: null,
    image_url: '',
  })
  assert.equal(mapped.number, 'A-01')
  assert.deepEqual(mapped.features, [])
  assert.ok(mapped.image.startsWith('https://'))
})
