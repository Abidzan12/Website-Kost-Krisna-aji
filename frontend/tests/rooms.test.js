import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  KOST_BOOKING_STEPS,
  KOST_EXCLUSIONS,
  KOST_FAQ_ITEMS,
  KOST_GALLERY,
  KOST_HERO_IMAGE,
  KOST_INCLUSIONS,
  KOST_INFO,
  KOST_ROOM_FACILITIES,
  KOST_SHARED_FACILITIES,
  formatAvailabilityLabel,
  rooms,
} from '../src/data/rooms.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(__dirname, '..')
const publicDir = path.join(frontendDir, 'public')
const intentFactsPath = path.resolve(frontendDir, '..', 'ai-service', 'model', 'jawaban_intent.json')

function assetFilePath(publicUrl) {
  const relative = publicUrl.startsWith('/') ? publicUrl.slice(1) : publicUrl
  return path.join(publicDir, relative)
}

test('KOST_HERO_IMAGE and all 6 KOST_GALLERY items resolve to real JPG files', () => {
  assert.equal(KOST_HERO_IMAGE, '/assets/kost/fasad-depan.jpg')
  const heroPath = assetFilePath(KOST_HERO_IMAGE)
  assert.ok(existsSync(heroPath), `Missing hero file: ${heroPath}`)
  assert.ok(statSync(heroPath).size > 0)

  assert.equal(KOST_GALLERY.length, 6)
  const seenUrls = new Set()
  for (const item of KOST_GALLERY) {
    assert.match(item.url, /^\/assets\/kost\/[a-z0-9-]+\.jpg$/)
    assert.equal(item.type, 'image')
    assert.ok(item.label.length > 0)
    assert.ok(item.alt.length > 0)
    assert.ok(item.position.length > 0)
    assert.ok(!seenUrls.has(item.url), `Duplicate gallery URL: ${item.url}`)
    seenUrls.add(item.url)

    const filePath = assetFilePath(item.url)
    assert.ok(existsSync(filePath), `Missing gallery file: ${filePath}`)
    assert.ok(statSync(filePath).size > 0)
  }

  for (const room of rooms) {
    assert.match(room.image, /^\/assets\/kost\/[a-z0-9-]+\.jpg$/)
    assert.ok(existsSync(assetFilePath(room.image)))
  }
})

test('KOST_INFO aligns with owner-confirmed facts in jawaban_intent.json', () => {
  const intents = JSON.parse(readFileSync(intentFactsPath, 'utf8'))

  assert.match(intents.F31.jawaban, /khusus putra/i)
  assert.equal(KOST_INFO.segment, 'Kost Khusus Putra')

  assert.match(intents.F01.jawaban, /10 kamar/i)
  assert.equal(KOST_INFO.totalUnits, 10)

  assert.match(intents.F03.jawaban, /1\.500\.000/)
  assert.equal(KOST_INFO.monthlyPrice, 1500000)

  assert.match(intents.F28.jawaban, /4\.200\.000/)
  assert.match(intents.F04.jawaban, /1\.400\.000/)
  assert.equal(KOST_INFO.quarterlyPrice, 4200000)
  assert.equal(KOST_INFO.quarterlyMonthlyRate, 1400000)
  assert.equal(KOST_INFO.monthlyPrice * 3 - KOST_INFO.quarterlyPrice, KOST_INFO.quarterlySavings)
  assert.equal(KOST_INFO.quarterlySavings, 300000)

  assert.match(intents.F29.jawaban, /500\.000/)
  assert.equal(KOST_INFO.minDp, 500000)

  assert.match(intents.F26.jawaban, /tidak ada uang jaminan/i)
  assert.equal(KOST_INFO.securityDeposit, 0)

  assert.match(intents.F21.jawaban, /maksimal 2 orang/i)
  assert.equal(KOST_INFO.maxOccupancy, 2)

  assert.equal(KOST_INFO.surveyHours, '09.00 – 17.00 WIB')

  assert.match(intents.F12.jawaban, /22\.00/)
  assert.equal(KOST_INFO.guestCurfew, '22.00 WIB')

  assert.match(intents.F17.jawaban, /transfer/i)
  assert.equal(KOST_INFO.paymentMethod, 'Transfer bank')

  assert.match(intents.F19.jawaban, /dikembalikan/i)
  assert.match(intents.F19.jawaban, /hangus/i)
  assert.match(KOST_INFO.dpPolicy, /dikembalikan/i)
  assert.match(KOST_INFO.dpPolicy, /hangus/i)

  const expectedAddress = intents.F15.jawaban.replace(/\.$/, '')
  assert.equal(KOST_INFO.addressFull, expectedAddress)
  assert.match(KOST_INFO.addressShort, /Sleman/)
})

test('facility, inclusion, exclusion, booking step, and FAQ lists include required disclosures', () => {
  const roomText = KOST_ROOM_FACILITIES.join(' | ')
  const sharedText = KOST_SHARED_FACILITIES.join(' | ')
  const inclusionText = KOST_INCLUSIONS.join(' | ')
  const exclusionText = KOST_EXCLUSIONS.join(' | ')
  const stepsText = KOST_BOOKING_STEPS.map((step) => `${step.title} ${step.description}`).join(' | ')
  const faqText = KOST_FAQ_ITEMS.map((item) => `${item.question} ${item.answer}`).join(' | ')
  const allCombined = [roomText, sharedText, inclusionText, exclusionText, stepsText, faqText].join(' | ')

  assert.match(roomText, /Wi-Fi 50 Mbps/i)
  assert.match(inclusionText, /Wi-Fi 50 Mbps/i)
  assert.match(sharedText, /CCTV 24 jam/i)
  assert.match(sharedText, /Akses penghuni 24 jam/i)

  assert.match(exclusionText, /tidak\s+(ada|tersedia)\s+water heater/i)
  assert.match(faqText, /tidak dilengkapi water heater/i)

  assert.match(exclusionText, /listrik.*token terpisah/i)
  assert.match(faqText, /listrik.*token terpisah/i)

  assert.match(stepsText, /transfer bank/i)
  assert.match(faqText, /transfer bank/i)

  assert.match(stepsText, /dikembalikan.*hangus/i)
  assert.match(faqText, /dikembalikan.*hangus/i)

  assert.equal(KOST_BOOKING_STEPS.length, 3)
  assert.ok(KOST_FAQ_ITEMS.length >= 5)
  assert.match(allCombined, /22\.00 WIB/)
  assert.match(allCombined, /500\.000/)
  assert.match(allCombined, /2 orang/i)
})

test('formatAvailabilityLabel handles all four loading and summary states', () => {
  const cases = [
    {
      summary: { total: 0, available: 0 },
      loading: true,
      expected: 'Memuat ketersediaan kamar...',
    },
    {
      summary: null,
      loading: true,
      expected: 'Memuat ketersediaan kamar...',
    },
    {
      summary: { total: 10, available: 4 },
      loading: false,
      expected: '4 dari 10 kamar tersedia',
    },
    {
      summary: { total: 10, available: 2 },
      loading: true,
      expected: '2 dari 10 kamar tersedia',
    },
    {
      summary: { total: 10, available: 0 },
      loading: false,
      expected: 'Seluruh 10 kamar sedang terisi',
    },
    {
      summary: { total: 0, available: 0 },
      loading: false,
      expected: 'Hubungi pengelola untuk cek ketersediaan',
    },
    {
      summary: undefined,
      loading: false,
      expected: 'Hubungi pengelola untuk cek ketersediaan',
    },
  ]

  for (const { summary, loading, expected } of cases) {
    assert.equal(formatAvailabilityLabel(summary, loading), expected)
  }
})
