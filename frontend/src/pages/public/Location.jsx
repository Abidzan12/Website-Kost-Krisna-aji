import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Car,
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  MapPin,
  MessageSquare,
  UserCheck,
} from 'lucide-react'
import { PageFrame } from '../../components/PageFrame'

const FULL_ADDRESS = 'Jl. Kaliurang, Dayu, Sinduharjo, Ngaglik, Kabupaten Sleman, DI Yogyakarta'
const MAPS_LINK = 'https://maps.google.com/?q=Kost+Krisna+Aji+Sleman'
const MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=Jl.+Kaliurang+Dayu+Sinduharjo+Ngaglik+Sleman&t=&z=15&ie=UTF8&iwloc=&output=embed'

const ACCESS_NOTES = [
  {
    icon: Compass,
    title: 'Koridor Jl. Kaliurang',
    body: 'Berada di wilayah Dayu, Sinduharjo, Ngaglik pada koridor Jl. Kaliurang yang terhubung langsung menuju kawasan Sleman utara dan Ring Road Utara.',
  },
  {
    icon: Car,
    title: 'Parkir Motor & Mobil',
    body: 'Area parkir tersedia di lingkungan hunian bagi penghuni maupun tamu yang datang untuk survei kamar secara langsung.',
  },
  {
    icon: UserCheck,
    title: 'Kunjungan Terjadwal',
    body: 'Konfirmasikan rencana kedatangan melalui pengajuan survei kamar atau Asisten AI agar pengelola siap mendampingi saat kunjungan.',
  },
]

export function Location() {
  const [chatOpen, setChatOpen] = useState(false)
  const [copyState, setCopyState] = useState('idle')
  const timerRef = useRef(null)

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
          <p className="location-eyebrow">
            <MapPin size={15} aria-hidden="true" />
            <span>Lokasi &amp; Kunjungan</span>
          </p>
          <h1>Jl. Kaliurang, Dayu, Sleman</h1>
          <p className="location-lead">
            Temukan titik lokasi Kost Krisna Aji di Sinduharjo, Ngaglik, Sleman. Calon penyewa dapat
            datang langsung pada jam survei untuk melihat kondisi kamar dan lingkungan sekitar.
          </p>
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
              <span>Dayu, Sinduharjo, Ngaglik, Sleman</span>
              <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer">
                Lihat peta penuh <ExternalLink size={14} aria-hidden="true" />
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
              <span className="location-label">Jadwal Survei &amp; Kunjungan</span>
              <div className="location-hours">
                <Clock size={18} aria-hidden="true" />
                <div>
                  <strong>Senin – Minggu</strong>
                  <span className="tabular">09.00 – 17.00 WIB</span>
                </div>
              </div>
              <p className="location-schedule-note">
                Pengelola menerima kunjungan survei setiap hari pada jam operasional. Untuk
                memastikan kamar pilihan sedang siap ditinjau, ajukan jadwal atau hubungi melalui
                Asisten AI terlebih dahulu.
              </p>
            </div>
          </aside>
        </section>

        <section className="location-access" aria-labelledby="location-access-heading">
          <div className="location-section-head">
            <span className="location-eyebrow-plain">Akses &amp; Lingkungan</span>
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
            <h2 id="location-cta-heading">Siap melihat pilihan kamar yang tersedia?</h2>
            <p>
              Bandingkan kamar Deluxe AC dan Standard AC yang sedang tersedia, atau tanyakan detail
              kunjungan langsung lewat Asisten AI.
            </p>
          </div>
          <div className="location-cta-actions">
            <Link className="button primary" to="/rooms">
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
