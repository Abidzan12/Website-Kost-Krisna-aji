import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BedDouble,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  Maximize2,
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
import '../../styles/home.css'

const ROOM_PLATES = [
  '/assets/plates/room-thumb-1.png',
  '/assets/plates/room-thumb-2.png',
  '/assets/plates/room-thumb-3.png',
]

const HERO_TABS = [
  { key: 'ALL', label: 'Semua Tipe' },
  { key: 'deluxe', label: 'Deluxe AC' },
  { key: 'standard', label: 'Standard AC' },
]

const BENEFITS = [
  {
    icon: ShieldCheck,
    tone: 'blue',
    title: 'Tarif Jelas & Transparan',
    description: 'Harga bulanan tampil langsung sesuai data kamar tanpa biaya tersembunyi.',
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
    description: 'Pilih unit yang tersedia, isi formulir singkat, lalu konfirmasi lewat WhatsApp.',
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

function resolveRoomPhoto(room, index) {
  if (room.imageUrl) return room.imageUrl
  if (room.image && !room.image.includes('images.unsplash.com')) return room.image
  return ROOM_PLATES[index % ROOM_PLATES.length]
}

export function Home() {
  const navigate = useNavigate()
  const { rooms, summary, loading, error, reload } = useRooms()
  const [chatOpen, setChatOpen] = useState(false)
  const [selectedTier, setSelectedTier] = useState('ALL')

  const availableRooms = useMemo(
    () => rooms.filter((room) => room.status === 'AVAILABLE'),
    [rooms],
  )

  const filteredRooms = useMemo(() => {
    if (selectedTier === 'ALL') return availableRooms
    return availableRooms.filter((room) =>
      String(room.type || '').toLowerCase().includes(selectedTier),
    )
  }, [availableRooms, selectedTier])

  const showcaseRooms = useMemo(() => filteredRooms.slice(0, 4), [filteredRooms])

  const minPrice = useMemo(() => {
    const source = filteredRooms.length ? filteredRooms : rooms
    if (!source.length) return 1250000
    return Math.min(...source.map((room) => Number(room.price) || 1250000))
  }, [filteredRooms, rooms])

  const selectedTierLabel =
    selectedTier === 'deluxe'
      ? 'Deluxe AC (4 × 4 m)'
      : selectedTier === 'standard'
        ? 'Standard AC (3 × 4 m)'
        : 'Deluxe AC & Standard AC'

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
                Kamar kost ber-AC siap huni dengan kamar mandi dalam, Wi-Fi 100 Mbps, dan suasana
                halaman asri. Cek ketersediaan unit secara langsung dan jadwalkan survei tanpa
                ribet.
              </p>
            </div>

            <div className="lp-search-dock">
              <div className="lp-dock-tabs" role="tablist" aria-label="Filter tipe kamar">
                {HERO_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={selectedTier === tab.key}
                    className={selectedTier === tab.key ? 'lp-dock-tab active' : 'lp-dock-tab'}
                    onClick={() => setSelectedTier(tab.key)}
                  >
                    <BedDouble size={15} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="lp-dock-bar">
                <div className="lp-dock-field">
                  <span>Tipe Kamar</span>
                  <strong>{selectedTierLabel}</strong>
                </div>
                <div className="lp-dock-field">
                  <span>Ketersediaan Live</span>
                  <strong className="tabular">
                    {loading
                      ? 'Memuat...'
                      : `${filteredRooms.length} dari ${summary.total} kamar tersedia`}
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Tarif Mulai</span>
                  <strong className="tabular">Rp {formatPrice(minPrice)} / bln</strong>
                </div>
                <div className="lp-dock-field">
                  <span>Jam Survei</span>
                  <strong className="tabular">09.00 – 17.00 WIB</strong>
                </div>
                <button
                  type="button"
                  className="lp-dock-submit"
                  onClick={() => navigate('/rooms')}
                >
                  Cari Kamar <ArrowRight size={16} aria-hidden="true" />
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
                <p className="lp-section-kicker">PILIHAN KAMAR TERSEDIA</p>
                <h2 id="featured-heading">Kamar yang Siap Dihuni Saat Ini</h2>
              </div>
              <Link className="lp-text-link" to="/rooms">
                Lihat semua kamar <ArrowRight size={16} aria-hidden="true" />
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

            {loading ? (
              <div className="lp-cards-grid" aria-busy="true" aria-label="Memuat kamar tersedia">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="lp-room-card preview-skeleton">
                    <div className="skeleton-media" />
                    <div className="skeleton-body">
                      <div className="skeleton-line short" />
                      <div className="skeleton-line medium" />
                      <div className="skeleton-line long" />
                    </div>
                  </div>
                ))}
              </div>
            ) : showcaseRooms.length > 0 ? (
              <div className="lp-cards-grid">
                {showcaseRooms.map((room, index) => (
                  <article key={room.id} className="lp-room-card">
                    <Link to={`/rooms/${room.id}`} className="lp-room-media">
                      <RoomPhoto
                        src={resolveRoomPhoto(room, index)}
                        alt={`Interior kamar ${room.number} tipe ${room.type}`}
                        roomNumber={room.number}
                      />
                      <span className="lp-status-pill">
                        <CheckCircle2 size={13} aria-hidden="true" /> Tersedia
                      </span>
                    </Link>

                    <div className="lp-room-body">
                      <div className="lp-room-top">
                        <h3>Kamar {room.number}</h3>
                        <span className="lp-room-type">{room.type}</span>
                      </div>

                      <div className="lp-room-meta">
                        <span>
                          <Maximize2 size={13} aria-hidden="true" /> {room.size}
                        </span>
                        <span>
                          <Wifi size={13} aria-hidden="true" /> Wi-Fi 100 Mbps
                        </span>
                      </div>

                      <div className="lp-room-bottom">
                        <div className="lp-room-price">
                          <small>mulai dari</small>
                          <strong className="tabular">Rp {formatPrice(room.price)}</strong>
                        </div>
                        <Link className="lp-card-cta" to={`/book/${room.id}`}>
                          Booking <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="preview-empty">
                <BedDouble size={28} aria-hidden="true" />
                <h3>Belum ada kamar tersedia untuk filter ini</h3>
                <p>
                  Coba pilih tab Semua Tipe di atas, lihat katalog lengkap, atau tanyakan estimasi
                  kamar kosong lewat Asisten AI.
                </p>
                <div className="preview-empty-actions">
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => setSelectedTier('ALL')}
                  >
                    Tampilkan Semua Tipe
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setChatOpen(true)}
                  >
                    <MessageSquare size={16} aria-hidden="true" /> Tanya Asisten AI
                  </button>
                </div>
              </div>
            )}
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
                  alt="Kamar Deluxe AC Kost Krisna Aji dengan pencahayaan alami"
                  loading="lazy"
                />
                <figcaption>
                  <strong>Deluxe AC · 4 × 4 m</strong>
                  <span>Ruang kerja nyaman &amp; bukaan cahaya alami</span>
                </figcaption>
              </figure>
              <figure className="lp-gallery-side">
                <img
                  src="/assets/plates/room-thumb-2.png"
                  alt="Kamar Standard AC Kost Krisna Aji yang rapi dan siap huni"
                  loading="lazy"
                />
                <figcaption>
                  <strong>Standard AC · 3 × 4 m</strong>
                  <span>Efisien dengan kamar mandi dalam</span>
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
                  <h2 id="cta-heading">Siap Menemukan Kamar yang Tepat?</h2>
                  <p>
                    Kunjungi langsung di Jl. Kaliurang, Dayu, Sleman (
                    <Clock size={13} aria-hidden="true" /> 09.00 – 17.00 WIB) atau ajukan jadwal
                    survei sekarang.
                  </p>
                </div>
              </div>

              <div className="lp-cta-actions">
                <Link className="lp-cta-primary" to="/rooms">
                  Lihat Kamar Tersedia <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link className="lp-cta-ghost" to="/lokasi">
                  Buka Halaman Lokasi
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageFrame>
  )
}
