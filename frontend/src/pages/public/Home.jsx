import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BedDouble,
  CalendarCheck2,
  Check,
  Clock,
  KeyRound,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Wifi,
} from 'lucide-react'
import { Alert } from '../../components/Alert'
import { PageFrame } from '../../components/PageFrame'
import { RoomPhoto } from '../../components/RoomPhoto'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice } from '../../utils/format'
import { buildPublicWhatsAppUrl } from '../../utils/whatsapp'
import '../../styles/home.css'

const BENEFITS = [
  {
    icon: ShieldCheck,
    tone: 'blue',
    title: 'Tarif Jelas & Transparan',
    description: 'Harga bulanan dan paket 3 bulan tampil langsung tanpa biaya tersembunyi.',
  },
  {
    icon: MessageSquare,
    tone: 'green',
    title: 'Asisten AI Siap Membantu',
    description: 'Tanyakan harga, fasilitas, atau jadwal survei kapan saja langsung di website.',
  },
  {
    icon: CalendarCheck2,
    tone: 'amber',
    title: 'Survei & Booking Mudah',
    description: 'Isi formulir singkat untuk jadwal survei atau booking, lalu konfirmasi lewat WhatsApp.',
  },
]

const INCLUDED_FEATURES = [
  'AC 1 PK di setiap kamar',
  'Wi-Fi cepat 100 Mbps',
  'Kamar mandi dalam pribadi',
  'Kasur double bed, meja & lemari',
  'Dapur & alat masak bersama',
  'Area parkir motor & mobil',
]

function resolveShowcasePhoto(room) {
  if (room?.image && !room.image.includes('images.unsplash.com')) return room.image
  return '/assets/plates/room-thumb-1.png'
}

export function Home() {
  const navigate = useNavigate()
  const { rooms, loading, error, reload } = useRooms()
  const [chatOpen, setChatOpen] = useState(false)

  const featuredRoom = useMemo(() => {
    if (!rooms.length) return null
    return rooms.find((room) => room.status === 'AVAILABLE') || rooms[0]
  }, [rooms])

  const roomType = featuredRoom?.type || 'Standard AC'
  const roomSize = featuredRoom?.size || '3 × 4 m'
  const monthlyPrice = featuredRoom?.price || 1500000
  const quarterlyPrice = featuredRoom?.priceQuarterly || 4200000
  const facilities = featuredRoom?.features?.length ? featuredRoom.features : INCLUDED_FEATURES
  const description =
    featuredRoom?.description ||
    'Kamar ber-AC siap huni dengan kamar mandi dalam, Wi-Fi 100 Mbps, dan perabot lengkap untuk keseharian yang tenang di kawasan Kaliurang.'

  return (
    <PageFrame chatOpen={chatOpen} onChatOpenChange={setChatOpen}>
      <div className="lp-page">
        <section className="lp-hero">
          <div className="lp-hero-bg" aria-hidden="true">
            <img src="/assets/plates/hero-courtyard-photo.png" alt="" />
            <div className="lp-hero-scrim" />
          </div>

          <div className="lp-hero-inner">
            <div className="lp-hero-copy">
              <p className="lp-kicker">
                <MapPin size={14} aria-hidden="true" />
                <span>JL. KALIURANG · DAYU, SLEMAN</span>
              </p>
              <h1>
                Hunian Nyaman, <span>Pilihan Tepat</span> di Kaliurang.
              </h1>
              <p className="lp-hero-lead">
                Kamar kost {roomType} siap huni dengan kamar mandi dalam, Wi-Fi 100 Mbps, dan
                suasana halaman asri. Jadwalkan survei atau ajukan booking secara langsung tanpa
                ribet.
              </p>
            </div>

            <div className="lp-search-dock">
              <div className="lp-dock-bar">
                <div className="lp-dock-field">
                  <span>Tipe Kamar</span>
                  <strong>
                    {roomType} ({roomSize})
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Tarif Bulanan</span>
                  <strong className="tabular">
                    {loading ? 'Memuat...' : `Rp ${formatPrice(monthlyPrice)} / bln`}
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Paket 3 Bulan</span>
                  <strong className="tabular">
                    {loading ? 'Memuat...' : `Rp ${formatPrice(quarterlyPrice)} / 3 bln`}
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Jam Survei</span>
                  <strong className="tabular">09.00 – 17.00 WIB</strong>
                </div>
                <button
                  type="button"
                  className="lp-dock-submit"
                  onClick={() => navigate('/book')}
                >
                  Ajukan Booking <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-benefits" aria-label="Keunggulan utama Kost Krisna Aji">
          <div className="lp-container lp-benefits-grid">
            {BENEFITS.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="lp-benefit-item">
                  <span className={`lp-benefit-icon tone-${item.tone}`}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="lp-section lp-featured" aria-labelledby="featured-heading">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <p className="lp-section-kicker">TIPE KAMAR KOST KRISNA AJI</p>
                <h2 id="featured-heading">Satu Tipe Kamar Lengkap, Siap Huni</h2>
              </div>
              <Link className="lp-text-link" to="/rooms">
                Lihat detail fasilitas <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            {error && (
              <div className="preview-alert-row">
                <Alert type="info">{error}</Alert>
                <button type="button" className="button secondary" onClick={reload}>
                  <RefreshCw size={15} aria-hidden="true" /> Muat ulang
                </button>
              </div>
            )}

            <article className="single-room-showcase">
              <div className="single-room-media">
                <RoomPhoto
                  src={resolveShowcasePhoto(featuredRoom)}
                  alt={`Interior kamar ${roomType} Kost Krisna Aji`}
                  roomNumber={roomType}
                />
              </div>

              <div className="single-room-body">
                <div className="single-room-header">
                  <span className="lp-room-type">
                    <BedDouble size={14} aria-hidden="true" /> Tipe Utama
                  </span>
                  <h3>{roomType}</h3>
                  <p>{description}</p>
                </div>

                <div className="single-room-pricing">
                  <div className="pricing-pill">
                    <span>Sewa Bulanan</span>
                    <strong className="tabular">
                      Rp {formatPrice(monthlyPrice)}
                      <small> / bulan</small>
                    </strong>
                  </div>
                  {quarterlyPrice && (
                    <div className="pricing-pill highlight">
                      <span>Paket Hemat 3 Bulan</span>
                      <strong className="tabular">
                        Rp {formatPrice(quarterlyPrice)}
                        <small> / 3 bulan</small>
                      </strong>
                    </div>
                  )}
                </div>

                <div className="lp-room-meta">
                  <span>
                    <Maximize2 size={14} aria-hidden="true" /> Luas {roomSize}
                  </span>
                  <span>
                    <Wifi size={14} aria-hidden="true" /> Wi-Fi 100 Mbps
                  </span>
                </div>

                <ul className="single-room-features">
                  {facilities.map((feature) => (
                    <li key={feature}>
                      <Check size={15} aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="single-room-actions">
                  <Link className="button primary" to="/book">
                    Booking / Jadwalkan Survei <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <a
                    className="button secondary"
                    href={buildPublicWhatsAppUrl('inquiry')}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={16} aria-hidden="true" /> Tanya via WhatsApp
                  </a>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="lp-section lp-about" aria-labelledby="about-heading">
          <div className="lp-container lp-about-grid">
            <div className="lp-about-copy">
              <p className="lp-section-kicker">TENTANG KOST KRISNA AJI</p>
              <h2 id="about-heading">Lingkungan Tenang, Fasilitas Lengkap untuk Keseharian</h2>
              <p className="lp-about-lead">
                Berlokasi di Jl. Kaliurang, Dayu, Sinduharjo, Ngaglik, Sleman. Setiap kamar
                dirancang agar penghuni bisa langsung menempati ruang yang bersih, terang, dan
                terawat tanpa repot menyiapkan perabot dasar.
              </p>

              <ul className="lp-about-list">
                {INCLUDED_FEATURES.map((feature) => (
                  <li key={feature}>
                    <Check size={16} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="lp-about-actions">
                <Link className="button primary" to="/lokasi">
                  Lihat Peta &amp; Lokasi <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setChatOpen(true)}
                >
                  <MessageSquare size={16} aria-hidden="true" /> Tanya Asisten AI
                </button>
              </div>
            </div>

            <div className="lp-about-gallery">
              <figure className="lp-gallery-main">
                <img
                  src="/assets/plates/room-thumb-1.png"
                  alt="Kamar Standard AC Kost Krisna Aji dengan pencahayaan alami"
                  loading="lazy"
                />
                <figcaption>
                  <strong>
                    {roomType} · {roomSize}
                  </strong>
                  <span>Ruang nyaman dengan bukaan cahaya alami</span>
                </figcaption>
              </figure>
              <figure className="lp-gallery-side">
                <img
                  src="/assets/plates/room-thumb-2.png"
                  alt="Interior rapi kamar Standard AC Kost Krisna Aji"
                  loading="lazy"
                />
                <figcaption>
                  <strong>Siap Huni · Perabot Lengkap</strong>
                  <span>Kasur, meja belajar, lemari &amp; kamar mandi dalam</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="lp-cta-section" id="location" aria-labelledby="cta-heading">
          <div className="lp-container">
            <div className="lp-cta-banner">
              <div className="lp-cta-left">
                <span className="lp-cta-icon">
                  <KeyRound size={24} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="cta-heading">Siap Menjadwalkan Survei atau Booking?</h2>
                  <p>
                    Kunjungi langsung di Jl. Kaliurang, Dayu, Sleman (
                    <Clock size={13} aria-hidden="true" /> 09.00 – 17.00 WIB) atau hubungi pengelola
                    lewat WhatsApp.
                  </p>
                </div>
              </div>

              <div className="lp-cta-actions">
                <Link className="lp-cta-primary" to="/book">
                  Ajukan Booking / Survei <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  className="lp-cta-ghost"
                  href={buildPublicWhatsAppUrl('survey')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Chat WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageFrame>
  )
}
