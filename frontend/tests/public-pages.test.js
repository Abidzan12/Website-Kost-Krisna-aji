import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  KOST_BOOKING_STEPS,
  KOST_EXCLUSIONS,
  KOST_FAQ_ITEMS,
  KOST_INCLUSIONS,
  KOST_INFO,
  KOST_ROOM_FACILITIES,
  KOST_SHARED_FACILITIES,
} from '../src/data/rooms.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(__dirname, '..')

function readFrontendFile(relativePath) {
  return readFileSync(path.join(frontendDir, relativePath), 'utf8')
}

test('PageFrame renders sticky header booking CTA and 3-column footer with admin link and contact details', () => {
  const pageFrame = readFrontendFile('src/components/PageFrame.jsx')
  const publicCss = readFrontendFile('src/styles/public.css')

  const headerMatch = pageFrame.match(/<header[\s\S]*?<\/header>/)
  const footerMatch = pageFrame.match(/<footer[\s\S]*?<\/footer>/)
  assert.ok(headerMatch, 'Expected <header> element in PageFrame.jsx')
  assert.ok(footerMatch, 'Expected <footer> element in PageFrame.jsx')

  const headerMarkup = headerMatch[0]
  const footerMarkup = footerMatch[0]

  assert.match(headerMarkup, /to="\/book"/)
  assert.match(headerMarkup, /Booking\s*\/\s*Survei/)
  assert.doesNotMatch(headerMarkup, /\/admin\/login/)

  assert.match(footerMarkup, /to="\/admin\/login"/)
  assert.match(footerMarkup, /KOST_INFO\.segment|Kost Khusus Putra/)
  assert.match(footerMarkup, /buildPublicWhatsAppUrl/)
  assert.match(footerMarkup, /KOST_WHATSAPP_DISPLAY/)
  assert.match(footerMarkup, /KOST_INFO\.addressFull/)
  assert.match(footerMarkup, /KOST_INFO\.surveyHours|09\.00\s*[–-]\s*17\.00\s*WIB/)

  assert.match(publicCss, /\.site-header\s*\{[\s\S]*?position:\s*sticky/)
  assert.match(publicCss, /\.footer-grid\s*\{[\s\S]*?grid-template-columns:/)
})

test('Home.jsx covers hero, Bento lightbox, package comparison, 3-step booking, FAQ accordion, and confirmed facts', () => {
  const home = readFrontendFile('src/pages/public/Home.jsx')

  assert.match(home, /useRooms\(\)/)
  assert.match(home, /formatAvailabilityLabel/)
  assert.match(home, /KOST_HERO_IMAGE/)
  assert.match(home, /KOST_GALLERY/)
  assert.match(home, /KOST_INFO\.segment/)
  assert.match(home, /KOST_INFO\.monthlyPrice/)
  assert.match(home, /KOST_INFO\.quarterlyPrice/)
  assert.match(home, /KOST_INFO\.quarterlySavings/)
  assert.match(home, /KOST_INFO\.minDp/)
  assert.match(home, /KOST_INFO\.dpPolicy/)
  assert.match(home, /KOST_BOOKING_STEPS/)
  assert.match(home, /KOST_FAQ_ITEMS/)
  assert.match(home, /KOST_INCLUSIONS/)
  assert.match(home, /KOST_EXCLUSIONS/)
  assert.match(home, /KOST_ROOM_FACILITIES/)
  assert.match(home, /KOST_SHARED_FACILITIES/)

  assert.match(home, /role="dialog"/)
  assert.match(home, /aria-modal="true"/)
  assert.match(home, /aria-expanded=/)
  assert.match(home, /aria-controls=/)
  assert.match(home, /buildPublicWhatsAppUrl/)

  const homeEvidence = [
    KOST_INFO.segment,
    KOST_INFO.dpPolicy,
    ...KOST_INCLUSIONS,
    ...KOST_EXCLUSIONS,
    ...KOST_ROOM_FACILITIES,
    ...KOST_SHARED_FACILITIES,
    ...KOST_BOOKING_STEPS.map((step) => `${step.title} ${step.description}`),
    ...KOST_FAQ_ITEMS.map((item) => `${item.question} ${item.answer}`),
  ].join(' ')

  assert.match(homeEvidence, /water heater/i)
  assert.match(homeEvidence, /CCTV 24 jam/i)
  assert.match(homeEvidence, /24 jam/i)
  assert.match(homeEvidence, /22\.00 WIB/)
  assert.match(homeEvidence, /token terpisah/i)
  assert.match(homeEvidence, /transfer bank/i)
  assert.match(homeEvidence, /dikembalikan[\s\S]*hangus/i)
  assert.match(homeEvidence, /2 orang/i)
  assert.match(homeEvidence, /Wi-Fi 50 Mbps/i)
  assert.match(homeEvidence, /tanpa uang jaminan/i)
  assert.match(homeEvidence, /300\.000/)
  assert.match(homeEvidence, /500\.000/)
})

test('Rooms.jsx differentiates with combined gallery, comparison table, fee breakdown, and live units', () => {
  const home = readFrontendFile('src/pages/public/Home.jsx')
  const roomsPage = readFrontendFile('src/pages/public/Rooms.jsx')

  assert.notEqual(home, roomsPage)
  assert.match(roomsPage, /useRooms\(\)/)
  assert.match(roomsPage, /formatAvailabilityLabel/)
  assert.match(roomsPage, /RoomGallery/)
  assert.match(roomsPage, /KOST_GALLERY/)
  assert.match(roomsPage, /KOST_ROOM_FACILITIES/)
  assert.match(roomsPage, /KOST_SHARED_FACILITIES/)
  assert.match(roomsPage, /KOST_INCLUSIONS/)
  assert.match(roomsPage, /KOST_EXCLUSIONS/)
  assert.match(roomsPage, /<table\b/)
  assert.match(roomsPage, /Termasuk Sewa/)
  assert.match(roomsPage, /Tidak Termasuk/)
  assert.match(roomsPage, /KOST_INFO\.monthlyPrice/)
  assert.match(roomsPage, /KOST_INFO\.quarterlyPrice/)
  assert.match(roomsPage, /KOST_INFO\.quarterlySavings/)
  assert.match(roomsPage, /KOST_INFO\.minDp/)
  assert.match(roomsPage, /KOST_INFO\.securityDeposit/)
  assert.match(roomsPage, /KOST_INFO\.dpPolicy/)
  assert.match(roomsPage, /buildPublicWhatsAppUrl/)
  assert.match(roomsPage, /\/book\/\$\{room\.id\}/)
  assert.match(roomsPage, /\/rooms\/\$\{room\.id\}/)
})

test('Location.jsx includes survey booking CTA, WhatsApp CTA, rooms link, and confirmed Sleman address', () => {
  const locationPage = readFrontendFile('src/pages/public/Location.jsx')

  assert.match(locationPage, /KOST_INFO\.addressFull/)
  assert.match(locationPage, /to="\/book"/)
  assert.match(locationPage, /Jadwalkan Survei Lokasi/)
  assert.match(locationPage, /buildPublicWhatsAppUrl/)
  assert.match(locationPage, /Chat WhatsApp/)
  assert.match(locationPage, /to="\/rooms"/)
  assert.match(locationPage, /KOST_INFO\.surveyHours/)
  assert.match(locationPage, /KOST_INFO\.guestCurfew/)
})

test('all modified and added JS/JSX files contain zero inline comments', () => {
  const files = [
    'src/data/rooms.js',
    'src/components/PageFrame.jsx',
    'src/pages/public/Home.jsx',
    'src/pages/public/Rooms.jsx',
    'src/pages/public/Location.jsx',
    'tests/rooms.test.js',
    'tests/public-pages.test.js',
  ]

  for (const file of files) {
    const content = readFrontendFile(file)
    const strippedUrls = content.replace(/https?:\/\/[^\s'"`)]+/g, '')
    assert.doesNotMatch(
      strippedUrls,
      /(^|[^\\])\/\/|\/\*|\*\//m,
      `Found inline comment syntax in ${file}`,
    )
  }
})
