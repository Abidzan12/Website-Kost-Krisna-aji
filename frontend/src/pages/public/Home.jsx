import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  Info,
  KeyRound,
  MapPin,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Wifi,
  X,
} from 'lucide-react'
import { Alert } from '../../components/Alert'
import { PageFrame } from '../../components/PageFrame'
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
} from '../../data/rooms'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice } from '../../utils/format'
import { buildPublicWhatsAppUrl } from '../../utils/whatsapp'
import '../../styles/home.css'

const TRUST_HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    tone: 'olive',
    title: 'Akses & CCTV 24 Jam',
    description:
      'Kost khusus putra (maks. 2 orang/kamar) dengan akses penghuni 24 jam, CCTV 24 jam, dan jam malam tamu pukul 22.00 WIB.',
  },
  {
    icon: Wifi,
    tone: 'emerald',
    title: 'Utilitas Inti Termasuk & Tanpa Deposit',
    description:
      'Wi-Fi 50 Mbps, air bersih, sampah, dan parkir motor/mobil sudah termasuk sewa. Tanpa uang jaminan (Rp 0).',
  },
  {
    icon: Wallet,
    tone: 'amber',
    title: 'Survei Fleksibel & DP Terjangkau',
    description:
      'Survei langsung setiap hari 09.00 – 17.00 WIB. Booking unit via transfer bank dengan DP minimal Rp 500.000.',
  },
]

export function Home() {
  const { summary, loading, error, reload } = useRooms()
  const [chatOpen, setChatOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [openFaqId, setOpenFaqId] = useState(KOST_FAQ_ITEMS[0]?.id || '')

  const availabilityLabel = formatAvailabilityLabel(summary, loading)
  const isEmptyInventory = !loading && Number(summary?.total || 0) === 0
  const isFullInventory = !loading && Number(summary?.total || 0) > 0 && Number(summary?.available || 0) === 0
  const availabilityTone = loading
    ? 'loading'
    : Number(summary?.available || 0) > 0
      ? 'available'
      : 'warning'

  const activePhoto = lightboxIndex !== null ? KOST_GALLERY[lightboxIndex] : null

  useEffect(() => {
    if (lightboxIndex === null) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setLightboxIndex(null)
      } else if (event.key === 'ArrowRight') {
        setLightboxIndex((current) =>
          current === null ? null : (current + 1) % KOST_GALLERY.length,
        )
      } else if (event.key === 'ArrowLeft') {
        setLightboxIndex((current) =>
          current === null ? null : (current - 1 + KOST_GALLERY.length) % KOST_GALLERY.length,
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxIndex])

  const showPrevPhoto = () => {
    setLightboxIndex((current) =>
      current === null ? 0 : (current - 1 + KOST_GALLERY.length) % KOST_GALLERY.length,
    )
  }

  const showNextPhoto = () => {
    setLightboxIndex((current) =>
      current === null ? 0 : (current + 1) % KOST_GALLERY.length,
    )
  }

  const toggleFaq = (id) => {
    setOpenFaqId((current) => (current === id ? '' : id))
  }

  return (
    <PageFrame chatOpen={chatOpen} onChatOpenChange={setChatOpen}>
      <div className="lp-page">
        <section className="lp-hero" aria-labelledby="hero-heading">
          <div className="lp-hero-bg" aria-hidden="true">
            <img src={KOST_HERO_IMAGE} alt="" />
            <div className="lp-hero-scrim" />
          </div>

          <div className="lp-hero-inner">
            <div className="lp-hero-copy">
              <div className="lp-hero-badges">
                <span className="lp-badge segment">
                  <Users size={14} aria-hidden="true" />
                  {KOST_INFO.segment}
                </span>
                <span className={`lp-badge availability tone-${availabilityTone}`} aria-live="polite">
                  <BedDouble size={14} aria-hidden="true" />
                  {availabilityLabel}
                </span>
              </div>

              <p className="lp-kicker">
                <MapPin size={14} aria-hidden="true" />
                <span>{KOST_INFO.addressShort.toUpperCase()}</span>
              </p>

              <h1 id="hero-heading">
                Hunian Putra Nyaman, <span>Siap Huni</span> di Kaliurang.
              </h1>

              <p className="lp-hero-lead">
                {KOST_INFO.totalUnits} kamar {KOST_INFO.roomType} ({KOST_INFO.roomSize}) dengan AC 1
                PK, kamar mandi dalam, Wi-Fi 50 Mbps, dan area parkir motor serta mobil yang luas.
              </p>

              {(isEmptyInventory || isFullInventory) && (
                <div className="lp-hero-inline-action">
                  <a
                    className="button secondary"
                    href={buildPublicWhatsAppUrl(isEmptyInventory ? 'inquiry' : 'waitlist')}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    {isEmptyInventory
                      ? 'Hubungi Pengelola via WhatsApp'
                      : 'Masuk Daftar Tunggu via WhatsApp'}
                  </a>
                </div>
              )}
            </div>

            {error && (
              <div className="lp-hero-alert">
                <Alert type="info">{error}</Alert>
                <button type="button" className="button secondary" onClick={reload}>
                  <RefreshCw size={15} aria-hidden="true" /> Muat ulang
                </button>
              </div>
            )}

            <div className="lp-search-dock">
              <div className="lp-dock-bar">
                <div className="lp-dock-field">
                  <span>Tipe Kamar</span>
                  <strong>
                    {KOST_INFO.roomType} ({KOST_INFO.roomSize})
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Tarif 1 Bulan</span>
                  <strong className="tabular">
                    Rp {formatPrice(KOST_INFO.monthlyPrice)} / bln
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Paket 3 Bulan</span>
                  <strong className="tabular">
                    Rp {formatPrice(KOST_INFO.quarterlyPrice)} / 3 bln (Hemat Rp{' '}
                    {formatPrice(KOST_INFO.quarterlySavings)})
                  </strong>
                </div>
                <div className="lp-dock-field">
                  <span>Jam Survei</span>
                  <strong className="tabular">{KOST_INFO.surveyHours}</strong>
                </div>
                <Link className="lp-dock-submit" to="/book">
                  Booking / Survei <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-benefits" aria-label="Ringkasan keunggulan Kost Krisna Aji">
          <div className="lp-container lp-benefits-grid">
            {TRUST_HIGHLIGHTS.map((item) => {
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

        <section className="lp-section lp-bento-section" aria-labelledby="gallery-heading">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <p className="lp-section-kicker">DOKUMENTASI ASLI PROPERTI</p>
                <h2 id="gallery-heading">Lihat Kondisi Kamar &amp; Area Kost</h2>
              </div>
              <Link className="lp-text-link" to="/rooms">
                Lihat rincian unit &amp; fasilitas <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="lp-bento-grid">
              {KOST_GALLERY.map((photo, index) => (
                <button
                  key={photo.url}
                  type="button"
                  className={`lp-bento-tile tile-${index + 1}`}
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`Perbesar foto ${photo.label}`}
                >
                  <img
                    src={photo.url}
                    alt={photo.alt}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    style={{ objectPosition: photo.position || 'center center' }}
                  />
                  <span className="lp-bento-scrim" aria-hidden="true" />
                  <span className="lp-bento-caption">
                    <strong>{photo.label}</strong>
                    <span className="lp-bento-zoom">
                      <Expand size={14} aria-hidden="true" /> Lihat foto
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-packages-section" aria-labelledby="pricing-heading">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <p className="lp-section-kicker">PILIHAN PAKET &amp; KETENTUAN SEWA</p>
                <h2 id="pricing-heading">Tarif Transparan Tanpa Biaya Tersembunyi</h2>
              </div>
              <Link className="lp-text-link" to="/rooms">
                Bandingkan fasilitas lengkap <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="lp-package-grid">
              <article className="lp-package-card">
                <div className="lp-package-head">
                  <span className="lp-package-tag">Fleksibel Bulanan</span>
                  <h3>Sewa 1 Bulan</h3>
                  <p className="lp-package-price tabular">
                    Rp {formatPrice(KOST_INFO.monthlyPrice)}
                    <span> / bulan</span>
                  </p>
                  <p className="lp-package-note">
                    Cocok untuk masa tinggal bertahap dengan pembayaran per bulan via transfer bank.
                  </p>
                </div>

                <ul className="lp-package-list">
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>
                      Kamar {KOST_INFO.roomType} ({KOST_INFO.roomSize}) siap huni
                    </span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Termasuk Wi-Fi 50 Mbps, air bersih, dan sampah</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Tanpa uang jaminan (Rp 0)</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Booking DP minimal Rp {formatPrice(KOST_INFO.minDp)}</span>
                  </li>
                </ul>

                <Link className="button secondary lp-package-cta" to="/book">
                  Pilih Paket 1 Bulan <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>

              <article className="lp-package-card featured">
                <div className="lp-package-head">
                  <span className="lp-package-tag savings">
                    <Sparkles size={13} aria-hidden="true" />
                    Hemat Rp {formatPrice(KOST_INFO.quarterlySavings)}
                  </span>
                  <h3>Paket 3 Bulan</h3>
                  <p className="lp-package-price tabular">
                    Rp {formatPrice(KOST_INFO.quarterlyPrice)}
                    <span> / 3 bulan</span>
                  </p>
                  <p className="lp-package-note tabular">
                    Setara Rp {formatPrice(KOST_INFO.quarterlyMonthlyRate)} / bulan (dibayar
                    sekaligus vs 3 × Rp {formatPrice(KOST_INFO.monthlyPrice)} = Rp{' '}
                    {formatPrice(KOST_INFO.monthlyPrice * 3)}).
                  </p>
                </div>

                <ul className="lp-package-list">
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>
                      Semua fasilitas kamar {KOST_INFO.roomType} ({KOST_INFO.roomSize})
                    </span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Termasuk Wi-Fi 50 Mbps, air bersih, dan sampah</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Tanpa uang jaminan (Rp 0)</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />
                    <span>Booking DP minimal Rp {formatPrice(KOST_INFO.minDp)} via transfer bank</span>
                  </li>
                </ul>

                <Link className="button primary lp-package-cta" to="/book">
                  Ajukan Paket 3 Bulan <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            </div>

            <div className="lp-disclosure-grid">
              <div className="lp-disclosure-card">
                <div className="lp-disclosure-title">
                  <span className="lp-disclosure-icon included">
                    <Check size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Sudah Termasuk &amp; Fasilitas</h3>
                    <p>Lengkap untuk kebutuhan belajar, kerja, dan istirahat</p>
                  </div>
                </div>
                <ul className="lp-disclosure-list included">
                  {KOST_INCLUSIONS.map((item) => (
                    <li key={item}>
                      <Check size={15} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="lp-facility-chips" aria-label="Fasilitas kamar dan bersama">
                  {[...KOST_ROOM_FACILITIES, ...KOST_SHARED_FACILITIES].map((facility) => (
                    <span key={facility} className="lp-facility-chip">
                      {facility}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lp-disclosure-card">
                <div className="lp-disclosure-title">
                  <span className="lp-disclosure-icon warning">
                    <AlertTriangle size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Hal Penting &amp; Ketentuan Penghuni</h3>
                    <p>Informasi jujur sebelum Anda memutuskan survei atau booking</p>
                  </div>
                </div>
                <ul className="lp-disclosure-list warning">
                  {KOST_EXCLUSIONS.map((item) => (
                    <li key={item}>
                      <Info size={15} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                  <li>
                    <Info size={15} aria-hidden="true" />
                    <span>
                      DP minimal Rp {formatPrice(KOST_INFO.minDp)} via {KOST_INFO.paymentMethod.toLowerCase()}.{' '}
                      {KOST_INFO.dpPolicy}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section lp-steps-section" aria-labelledby="steps-heading">
          <div className="lp-container">
            <div className="lp-section-head">
              <div>
                <p className="lp-section-kicker">ALUR SURVEI &amp; PEMESANAN</p>
                <h2 id="steps-heading">3 Langkah Mudah Menempati Kamar</h2>
              </div>
              <Link className="lp-text-link" to="/book">
                Buka formulir booking <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <ol className="lp-steps-grid">
              {KOST_BOOKING_STEPS.map((item) => (
                <li key={item.step} className="lp-step-card">
                  <span className="lp-step-number tabular">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-section lp-faq-section" aria-labelledby="faq-heading">
          <div className="lp-container lp-faq-layout">
            <div className="lp-faq-intro">
              <p className="lp-section-kicker">FAQ &amp; TATA TERTIB</p>
              <h2 id="faq-heading">Pertanyaan yang Sering Ditanyakan</h2>
              <p>
                Semua jawaban di sini merujuk langsung pada ketentuan resmi pengelola Kost Krisna
                Aji. Masih ada hal khusus yang ingin ditanyakan?
              </p>
              <div className="lp-faq-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setChatOpen(true)}
                >
                  <MessageSquare size={16} aria-hidden="true" /> Tanya Asisten AI
                </button>
                <Link className="button secondary" to="/lokasi">
                  Lihat Peta &amp; Lokasi <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lp-faq-list">
              {KOST_FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id
                const panelId = `faq-panel-${item.id}`
                const buttonId = `faq-btn-${item.id}`
                return (
                  <div key={item.id} className={isOpen ? 'lp-faq-item open' : 'lp-faq-item'}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        className="lp-faq-trigger"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleFaq(item.id)}
                      >
                        <span>{item.question}</span>
                        <ChevronDown size={18} aria-hidden="true" />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="lp-faq-panel"
                      hidden={!isOpen}
                    >
                      <p>{item.answer}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="lp-cta-section" aria-labelledby="cta-heading">
          <div className="lp-container">
            <div className="lp-cta-banner">
              <div className="lp-cta-left">
                <span className="lp-cta-icon">
                  <KeyRound size={24} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="cta-heading">Siap Survei Lokasi atau Booking Kamar?</h2>
                  <p>
                    <span>{KOST_INFO.addressFull}</span>
                    <span className="lp-cta-hours">
                      <Clock size={14} aria-hidden="true" />
                      Survei {KOST_INFO.surveyDays}, {KOST_INFO.surveyHours}
                    </span>
                  </p>
                </div>
              </div>

              <div className="lp-cta-actions">
                <Link className="lp-cta-primary" to="/book">
                  Booking / Survei <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  className="lp-cta-ghost"
                  href={buildPublicWhatsAppUrl('survey')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Chat WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      {activePhoto && (
        <div
          className="lp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-caption-title"
          onClick={() => setLightboxIndex(null)}
        >
          <div className="lp-lightbox-dialog" onClick={(event) => event.stopPropagation()}>
            <div className="lp-lightbox-top">
              <div className="lp-lightbox-counter tabular">
                Foto {lightboxIndex + 1} / {KOST_GALLERY.length}
              </div>
              <button
                type="button"
                className="lp-lightbox-close"
                aria-label="Tutup pratinjau foto"
                onClick={() => setLightboxIndex(null)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="lp-lightbox-stage">
              <button
                type="button"
                className="lp-lightbox-nav prev"
                aria-label="Foto sebelumnya"
                onClick={showPrevPhoto}
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>

              <figure className="lp-lightbox-figure">
                <img src={activePhoto.url} alt={activePhoto.alt} />
                <figcaption>
                  <strong id="lightbox-caption-title">{activePhoto.label}</strong>
                  <span>{activePhoto.alt}</span>
                </figcaption>
              </figure>

              <button
                type="button"
                className="lp-lightbox-nav next"
                aria-label="Foto berikutnya"
                onClick={showNextPhoto}
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </PageFrame>
  )
}
