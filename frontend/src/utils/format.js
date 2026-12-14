import { rooms as fallbackRooms } from '../data/rooms.js'

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'http://localhost:3001/api/v1'

const mediaOrigin = API_BASE_URL.replace(/\/api\/v1\/?$/, '')

export function resolveMediaUrl(url) {
  if (!url) return ''
  if (url.startsWith('/uploads/')) return `${mediaOrigin}${url}`
  return url
}

export const formatPrice = (value) => new Intl.NumberFormat('id-ID').format(Number(value || 0))

export const todayIso = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)

export function addMonthsIso(dateString, months = 1) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateString || '').slice(0, 10))
  if (!match) return todayIso()
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1 + months
  const day = Number(match[3])
  const target = new Date(Date.UTC(year, monthIndex, 1))
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return target.toISOString().slice(0, 10)
}

export function roomFromApi(room) {
  const rawMedia = Array.isArray(room.media) ? room.media : []
  const media = rawMedia
    .filter((item) => item && typeof item.url === 'string' && item.url)
    .map((item) => ({
      url: resolveMediaUrl(item.url),
      type: item.type === 'video' ? 'video' : 'image',
    }))
  const firstImage = media.find((item) => item.type === 'image')?.url
  const resolvedCover = resolveMediaUrl(room.image_url)
  return {
    id: room.id,
    number: room.room_number,
    type: room.room_type,
    price: room.price_monthly,
    priceQuarterly: room.price_quarterly || null,
    size: room.size_sqm,
    status: room.status,
    image:
      firstImage ||
      resolvedCover ||
      fallbackRooms.find((item) => item.number === room.room_number)?.image ||
      fallbackRooms[0].image,
    media,
    features: Array.isArray(room.facilities) ? room.facilities : [],
    description:
      room.description || 'Kamar nyaman dengan fasilitas yang mendukung keseharian.',
  }
}

export function getChatSessionId() {
  const stored = localStorage.getItem('kka_chat_session')
  if (stored) return stored
  const value = `sess_${crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '').slice(0, 20) : Date.now()}`
  localStorage.setItem('kka_chat_session', value)
  return value
}
