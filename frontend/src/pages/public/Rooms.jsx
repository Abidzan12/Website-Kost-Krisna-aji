import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BedDouble,
  Check,
  Clock,
  MapPin,
  Maximize2,
  MessageCircle,
  RefreshCw,
  Wifi,
} from 'lucide-react'
import { Alert } from '../../components/Alert'
import { PageFrame } from '../../components/PageFrame'
import { RoomPhoto } from '../../components/RoomPhoto'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice } from '../../utils/format'
import { buildPublicWhatsAppUrl } from '../../utils/whatsapp'

const DEFAULT_FEATURES = [
  'AC 1 PK',
  'Wi-Fi 50 Mbps',
  'TV',
  'Double bed',
  'Kamar mandi dalam',
  'Meja & lemari',
]

export function Rooms() {
  const { rooms, loading, isFallback, error, reload } = useRooms()

  const primaryRoom = useMemo(() => {
    if (!rooms.length) return null
    return rooms.find((room) => room.status === 'AVAILABLE') || rooms[0]
  }, [rooms])

  const roomType = primaryRoom?.type || 'Standard AC'
  const roomSize = primaryRoom?.size || '3 × 4 m'
  const monthlyPrice = primaryRoom?.price || 1500000
  const quarterlyPrice = primaryRoom?.priceQuarterly || 4200000
  const facilities = primaryRoom?.features?.length ? primaryRoom.features : DEFAULT_FEATURES
  const description =
    primaryRoom?.description ||
    'Unit Standard AC siap huni dengan pencahayaan alami, perabot lengkap, Wi-Fi cepat 50 Mbps, dan kamar mandi dalam pribadi.'
  const photoSrc =
    primaryRoom?.image && !primaryRoom.image.includes('images.unsplash.com')
      ? primaryRoom.image
      : '/assets/plates/room-thumb-1.png'

  return (
    <PageFrame>
      <section className="catalog-intro">
        <div>
          <h1>Kamar Kost Krisna Aji</h1>
        </div>
        <p>
          Kost Krisna Aji menyediakan satu tipe kamar unggulan ({roomType}) dengan standar fasilitas
          yang sama di seluruh unit. Ajukan survei lokasi atau booking kamar dengan mudah.
        </p>
      </section>

      <section className="catalog-list">
        {error && (
          <div className="preview-alert-row">
            <Alert type="info">{error}</Alert>
            <button type="button" className="button secondary" onClick={reload}>
              <RefreshCw size={15} aria-hidden="true" /> Muat ulang
            </button>
          </div>
        )}

        <article className="single-room-showcase catalog-showcase">
          <div className="single-room-media">
            <RoomPhoto
              src={photoSrc}
              alt={`Interior kamar ${roomType} Kost Krisna Aji`}
              roomNumber={roomType}
            />
          </div>

          <div className="single-room-body">
            <div className="single-room-header">
              <span className="lp-room-type">
                <BedDouble size={14} aria-hidden="true" /> Tipe Kamar Kost Krisna Aji
              </span>
              <h2>{roomType}</h2>
              <p>{description}</p>
            </div>

            <div className="single-room-pricing">
              <div className="pricing-pill">
                <span>Tarif Bulanan</span>
                <strong className="tabular">
                  {loading ? 'Memuat...' : `Rp ${formatPrice(monthlyPrice)}`}
                  <small> / bulan</small>
                </strong>
              </div>
              {quarterlyPrice && (
                <div className="pricing-pill highlight">
                  <span>Paket 3 Bulan</span>
                  <strong className="tabular">
                    {loading ? 'Memuat...' : `Rp ${formatPrice(quarterlyPrice)}`}
                    <small> / 3 bulan</small>
                  </strong>
                </div>
              )}
            </div>

            <div className="lp-room-meta">
              <span>
                <Maximize2 size={14} aria-hidden="true" /> Ukuran {roomSize}
              </span>
              <span>
                <Wifi size={14} aria-hidden="true" /> Wi-Fi 50 Mbps
              </span>
              <span>
                <Clock size={14} aria-hidden="true" /> Survei 09.00 – 17.00 WIB
              </span>
              <span>
                <MapPin size={14} aria-hidden="true" /> Jl. Kaliurang, Sleman
              </span>
            </div>

            <div className="catalog-facilities-block">
              <h3>Fasilitas di Setiap Kamar</h3>
              <ul className="single-room-features">
                {facilities.map((feature) => (
                  <li key={feature}>
                    <Check size={15} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="single-room-actions">
              <Link className="button primary" to="/book">
                Booking / Jadwalkan Survei <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {primaryRoom?.id && !isFallback && (
                <Link className="button secondary" to={`/rooms/${primaryRoom.id}`}>
                  Lihat detail &amp; galeri unit
                </Link>
              )}
              <a
                className="button secondary"
                href={buildPublicWhatsAppUrl('inquiry')}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} aria-hidden="true" /> Hubungi via WhatsApp
              </a>
            </div>
          </div>
        </article>
      </section>
    </PageFrame>
  )
}
