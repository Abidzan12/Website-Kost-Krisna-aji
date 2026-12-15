import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  Car,
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'
import { PageFrame } from '../../components/PageFrame'
import { KOST_INFO } from '../../data/rooms'
import { KOST_WHATSAPP_DISPLAY, buildPublicWhatsAppUrl } from '../../utils/whatsapp'

const FULL_ADDRESS = KOST_INFO.addressFull
const MAPS_LINK = 'https://maps.google.com/?q=Kost+Krisna+Aji+Sleman'
const MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=Jl.+Kaliurang+Dayu+Sinduharjo+Ngaglik+Sleman&t=&z=15&ie=UTF8&iwloc=&output=embed'

const ACCESS_NOTES = [
  {
    icon: Compass,
    title: 'Koridor Jl. Kaliurang · Khusus Putra',
    body: 'Berlokasi di Dayu, Sinduharjo, Ngaglik, Sleman sebagai kost khusus putra yang tenang dan nyaman untuk hunian jangka pendek maupun panjang.',
  },
  {
    icon: Car,
    title: 'Parkir Motor & Mobil Luas',
    body: 'Tersedia area parkir luas untuk motor dan mobil di lingkungan kos, memudahkan penghuni maupun tamu yang datang survei langsung.',
  },
  {
    icon: ShieldCheck,
    title: 'Akses 24 Jam & CCTV 24 Jam',
    body: `Penghuni memiliki akses 24 jam dengan pengawasan CCTV 24 jam. Jam malam tamu berkunjung pukul ${KOST_INFO.guestCurfew}; tamu menginap wajib melapor kepada pengelola.`,
  },
  {
    icon: CalendarCheck,
    title: 'Survei Terjadwal Setiap Hari',
    body: `Kunjungan survei dibuka ${KOST_INFO.surveyDays} pukul ${KOST_INFO.surveyHours}. Ajukan jadwal lewat formulir survei atau konfirmasi via WhatsApp sebelum datang.`,
  },
]

export function Location() {
  const [chatOpen, setChatOpen] = useState(false)
  const [copyState, setCopyState] = useState('idle')
  const timerRef = useRef(null)
  const whatsappSurveyUrl = buildPublicWhatsAppUrl('survey')

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const handleCopyAddress = async () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(FULL_ADDRESS)
      } else {
        const helper = document.createElement('textarea')
        helper.value = FULL_ADDRESS
        helper.setAttribute('readonly', '')
        helper.style.position = 'fixed'
        helper.style.left = '-9999px'
        document.body.appendChild(helper)
        helper.select()
        const copied = document.execCommand('copy')
        document.body.removeChild(helper)
        if (!copied) {
          throw new Error('copy-failed')
        }
      }
      setCopyState('copied')
    } catch {
      setCopyState('error')
    }

    timerRef.current = window.setTimeout(() => {
      setCopyState('idle')
    }, 2800)
  }

  return (
    <PageFrame chatOpen={chatOpen} onChatOpenChange={setChatOpen}>
      <div className="location-page">
        <section className="location-hero">
          <div className="location-hero-meta">
            <p className="location-eyebrow">
              <MapPin size={15} aria-hidden="true" />
              <span>Lokasi &amp; Kunjungan</span>
            </p>
            <span className="location-segment-badge">{KOST_INFO.segment}</span>
          </div>
          <h1>{KOST_INFO.addressShort}</h1>
          <p className="location-lead">
            Temukan titik lokasi {KOST_INFO.name} di Sinduharjo, Ngaglik, Sleman. Calon penghuni
            dapat menjadwalkan survei langsung pada jam operasional untuk meninjau kamar{' '}
            {KOST_INFO.roomType} dan area parkir secara langsung.
          </p>
          <div className="location-hero-actions">
            <Link className="button primary" to="/book">
              <span>Jadwalkan Survei Lokasi</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <a
              className="button location-wa-button"
              href={whatsappSurveyUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>Chat WhatsApp</span>
            </a>
            <Link className="button secondary" to="/rooms">
              <span>Lihat Kamar Tersedia</span>
            </Link>
            <button
              type="button"
              className="button secondary"
              onClick={() => setChatOpen(true)}
            >
              <MessageSquare size={16} aria-hidden="true" />
              <span>Tanya Asisten AI</span>
            </button>
          </div>
        </section>

        <section className="location-main" aria-label="Peta dan informasi alamat">
          <div className="location-map-card">
            <div className="location-map-frame">
              <iframe
                src={MAPS_EMBED_URL}
                title="Peta lokasi Kost Krisna Aji di Jl. Kaliurang, Dayu, Sinduharjo, Ngaglik, Sleman"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="location-map-caption">
              <span>Dayu, Sinduharjo, Ngaglik, Sleman 56483</span>
              <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer">
                <span>Lihat peta penuh</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

          <aside className="location-info-card">
            <div className="location-block">
              <span className="location-label">Alamat Lengkap</span>
              <address className="location-address">{FULL_ADDRESS}</address>

              <div className="location-info-actions">
                <button
                  type="button"
                  className={
                    copyState === 'copied'
                      ? 'location-copy-button copied'
                      : 'location-copy-button'
                  }
                  onClick={handleCopyAddress}
                >
                  {copyState === 'copied' ? (
                    <>
                      <Check size={15} aria-hidden="true" />
                      <span>Alamat tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} aria-hidden="true" />
                      <span>Salin Alamat</span>
                    </>
                  )}
                </button>

                <a
                  className="location-maps-link"
                  href={MAPS_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Buka di Google Maps</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>

              <p className="location-copy-feedback" role="status" aria-live="polite">
                {copyState === 'copied' && (
                  <span key="copied">Alamat lengkap berhasil disalin ke clipboard.</span>
                )}
                {copyState === 'error' && (
                  <span key="error">
                    Gagal menyalin otomatis. Silakan pilih dan salin alamat di atas secara manual.
                  </span>
                )}
              </p>
            </div>

            <div className="location-block location-schedule">
              <span className="location-label">Jadwal Survei &amp; Ketentuan Kunjungan</span>
              <div className="location-hours">
                <Clock size={18} aria-hidden="true" />
                <div>
                  <strong>{KOST_INFO.surveyDays}</strong>
                  <span className="tabular">{KOST_INFO.surveyHours}</span>
                </div>
              </div>
              <dl className="location-facts-list">
                <div>
                  <dt>Tipe Hunian</dt>
                  <dd>{KOST_INFO.segment}</dd>
                </div>
                <div>
                  <dt>Parkir</dt>
                  <dd>Motor &amp; mobil luas</dd>
                </div>
                <div>
                  <dt>Akses &amp; Keamanan</dt>
                  <dd>Akses penghuni 24 jam · CCTV 24 jam</dd>
                </div>
                <div>
                  <dt>Aturan Tamu</dt>
                  <dd>Jam malam tamu {KOST_INFO.guestCurfew} · Menginap wajib lapor</dd>
                </div>
                <div>
                  <dt>WhatsApp Pengelola</dt>
                  <dd className="tabular">{KOST_WHATSAPP_DISPLAY}</dd>
                </div>
              </dl>
              <p className="location-schedule-note">
                Konfirmasi jadwal survei melalui formulir online atau WhatsApp agar pengelola dapat
                menyiapkan kamar untuk Anda tinjau.
              </p>
            </div>
          </aside>
        </section>

        <section className="location-access" aria-labelledby="location-access-heading">
          <div className="location-section-head">
            <span className="location-eyebrow-plain">Akses &amp; Operasional</span>
            <h2 id="location-access-heading">Informasi praktis sebelum berkunjung</h2>
          </div>

          <div className="location-access-grid">
            {ACCESS_NOTES.map((item) => {
              const Icon = item.icon
              return (
                <article className="location-access-card" key={item.title}>
                  <span className="location-access-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              )
            })}
          </div>
        </section>

        <section className="location-cta" aria-labelledby="location-cta-heading">
          <div className="location-cta-copy">
            <span className="location-eyebrow-plain">Langkah Berikutnya</span>
            <h2 id="location-cta-heading">Siap survei lokasi atau cek kamar tersedia?</h2>
            <p>
              Jadwalkan kunjungan survei antara pukul {KOST_INFO.surveyHours}, hubungi pengelola via
              WhatsApp, lihat daftar unit {KOST_INFO.roomType}, atau tanyakan detail lainnya ke
              Asisten AI.
            </p>
          </div>
          <div className="location-cta-actions">
            <Link className="button primary" to="/book">
              <span>Jadwalkan Survei Lokasi</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <a
              className="button location-wa-button"
              href={whatsappSurveyUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>Chat WhatsApp</span>
            </a>
            <Link className="button secondary" to="/rooms">
              <span>Lihat Kamar Tersedia</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="button secondary"
              onClick={() => setChatOpen(true)}
            >
              <MessageSquare size={16} aria-hidden="true" />
              <span>Tanya Asisten AI</span>
            </button>
          </div>
        </section>
      </div>
    </PageFrame>
  )
}
