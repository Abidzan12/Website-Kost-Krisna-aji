import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BedDouble,
  Check,
  Clock,
  Info,
  MapPin,
  Maximize2,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
  Wifi,
} from 'lucide-react'
import { Alert } from '../../components/Alert'
import { PageFrame } from '../../components/PageFrame'
import { RoomGallery } from '../../components/RoomPhoto'
import {
  KOST_EXCLUSIONS,
  KOST_GALLERY,
  KOST_INCLUSIONS,
  KOST_INFO,
  KOST_ROOM_FACILITIES,
  KOST_SHARED_FACILITIES,
  formatAvailabilityLabel,
  rooms as fallbackRooms,
} from '../../data/rooms'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice } from '../../utils/format'
import { buildPublicWhatsAppUrl } from '../../utils/whatsapp'

function buildCombinedGallery(roomList) {
  const galleryByUrl = new Map(KOST_GALLERY.map((item) => [item.url, item]))
  const fallbackUrls = new Set([
    ...KOST_GALLERY.map((item) => item.url),
    ...fallbackRooms.map((item) => item.image),
  ])
  const seen = new Set()
  const adminMedia = []

  const pushUnique = (target, item) => {
    if (!item || !item.url || seen.has(item.url)) return
    seen.add(item.url)
    target.push(item)
  }

  for (const room of roomList) {
    if (Array.isArray(room?.media)) {
      for (const mediaItem of room.media) {
        if (!mediaItem?.url) continue
        const preset = galleryByUrl.get(mediaItem.url)
        const mediaType = mediaItem.type === 'video' ? 'video' : 'image'
        pushUnique(adminMedia, {
          url: mediaItem.url,
          type: mediaType,
          label:
            mediaItem.label ||
            mediaItem.caption ||
            preset?.label ||
            (mediaType === 'video' ? `Video Kamar ${room.number}` : `Kamar ${room.number}`),
          alt:
            mediaItem.alt ||
            mediaItem.caption ||
            preset?.alt ||
            `Media kamar ${room.number} ${KOST_INFO.name}`,
          position: mediaItem.position || preset?.position,
        })
      }
    }

    if (room?.image && !fallbackUrls.has(room.image)) {
      pushUnique(adminMedia, {
        url: room.image,
        type: 'image',
        label: `Kamar ${room.number}`,
        alt: `Foto kamar ${room.number} ${KOST_INFO.name}`,
      })
    }
  }

  const combined = [...adminMedia]
  for (const preset of KOST_GALLERY) {
    pushUnique(combined, preset)
  }
  return combined
}

export function Rooms() {
  const { rooms, summary, loading, isFallback, error, reload } = useRooms()

  const availabilityLabel = formatAvailabilityLabel(summary, loading)
  const isAllOccupied = !loading && summary.total > 0 && summary.available === 0
  const isEmptyInventory = !loading && summary.total === 0

  const galleryItems = useMemo(() => buildCombinedGallery(rooms), [rooms])
  const sortedRooms = useMemo(
    () =>
      rooms
        .slice()
        .sort((a, b) =>
          String(a.number || '').localeCompare(String(b.number || ''), 'id', { numeric: true }),
        ),
    [rooms],
  )

  const availabilityBadgeClass =
    summary.available > 0
      ? 'rooms-availability-badge available'
      : isAllOccupied
        ? 'rooms-availability-badge occupied'
        : 'rooms-availability-badge'

  return (
    <PageFrame>
      <section className="catalog-intro rooms-header-band">
        <div className="rooms-header-main">
          <div className="rooms-badge-row">
            <span className="rooms-segment-badge">{KOST_INFO.segment}</span>
            <span className={availabilityBadgeClass} aria-live="polite">
              {availabilityLabel}
            </span>
          </div>
          <h1>
            Spesifikasi {KOST_INFO.roomType} ({KOST_INFO.roomSize}) &amp; Unit Tersedia
          </h1>
          <p className="rooms-header-lead">
            Rincian lengkap fasilitas kamar, area bersama, cakupan biaya sewa, ketentuan penghuni,
            hingga status ketersediaan setiap kamar di {KOST_INFO.name}.
          </p>
          <div className="rooms-quick-meta">
            <span>
              <Maximize2 size={15} aria-hidden="true" /> {KOST_INFO.roomType} ({KOST_INFO.roomSize})
            </span>
            <span>
              <Users size={15} aria-hidden="true" /> Maks. {KOST_INFO.maxOccupancy} orang/kamar
            </span>
            <span>
              <Clock size={15} aria-hidden="true" /> Survei {KOST_INFO.surveyHours}
            </span>
            <span>
              <MapPin size={15} aria-hidden="true" /> {KOST_INFO.addressShort}
            </span>
          </div>
        </div>

        <div className="rooms-header-actions">
          <Link className="button primary" to="/book">
            Booking / Jadwalkan Survei <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <a
            className="button secondary"
            href={buildPublicWhatsAppUrl(isAllOccupied ? 'waitlist' : 'inquiry')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} aria-hidden="true" />{' '}
            {isAllOccupied ? 'Daftar Waitlist WhatsApp' : 'Tanya via WhatsApp'}
          </a>
        </div>
      </section>

      <div className="catalog-list rooms-content">
        {error && (
          <div className="preview-alert-row">
            <Alert type="info">{error}</Alert>
            <button type="button" className="button secondary" onClick={reload}>
              <RefreshCw size={15} aria-hidden="true" /> Muat ulang
            </button>
          </div>
        )}

        {isEmptyInventory && (
          <div className="rooms-empty-banner" role="status">
            <div>
              <strong>{availabilityLabel}</strong>
              <p>
                Data unit kamar belum tersedia saat ini. Silakan hubungi pengelola melalui WhatsApp
                untuk informasi ketersediaan terbaru atau muat ulang halaman.
              </p>
            </div>
            <div className="rooms-empty-actions">
              <a
                className="button primary"
                href={buildPublicWhatsAppUrl('inquiry')}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} aria-hidden="true" /> Hubungi Pengelola
              </a>
              <button type="button" className="button secondary" onClick={reload}>
                <RefreshCw size={15} aria-hidden="true" /> Muat ulang
              </button>
            </div>
          </div>
        )}

        <section className="rooms-showcase-section" aria-labelledby="rooms-gallery-heading">
          <article className="single-room-showcase catalog-showcase">
            <RoomGallery items={galleryItems} roomNumber={KOST_INFO.roomType} />

            <div className="single-room-body">
              <div className="single-room-header">
                <span className="lp-room-type">
                  <BedDouble size={14} aria-hidden="true" /> {KOST_INFO.segment}
                </span>
                <h2 id="rooms-gallery-heading">
                  {KOST_INFO.roomType} · {KOST_INFO.roomSize}
                </h2>
                <p>
                  Seluruh unit memiliki ukuran, perabot, dan standar fasilitas yang sama, dilengkapi
                  kamar mandi dalam pribadi, Wi-Fi {50} Mbps, dan akses penghuni 24 jam.
                </p>
              </div>

              <div className="single-room-pricing">
                <div className="pricing-pill">
                  <span>Tarif 1 Bulan</span>
                  <strong className="tabular">
                    Rp {formatPrice(KOST_INFO.monthlyPrice)}
                    <small> / bulan</small>
                  </strong>
                </div>
                <div className="pricing-pill highlight">
                  <span>Paket 3 Bulan · Hemat Rp {formatPrice(KOST_INFO.quarterlySavings)}</span>
                  <strong className="tabular">
                    Rp {formatPrice(KOST_INFO.quarterlyPrice)}
                    <small> / 3 bulan</small>
                  </strong>
                </div>
              </div>

              <div className="lp-room-meta">
                <span>
                  <Maximize2 size={14} aria-hidden="true" /> Ukuran {KOST_INFO.roomSize}
                </span>
                <span>
                  <Wifi size={14} aria-hidden="true" /> Wi-Fi 50 Mbps
                </span>
                <span>
                  <ShieldCheck size={14} aria-hidden="true" /> CCTV 24 jam
                </span>
                <span>
                  <Wallet size={14} aria-hidden="true" /> Tanpa uang jaminan (Rp 0)
                </span>
              </div>

              <div className="single-room-actions">
                <a className="button primary" href="#unit-availability">
                  Lihat Ketersediaan Unit <ArrowRight size={16} aria-hidden="true" />
                </a>
                <Link className="button secondary" to="/book">
                  Ajukan Booking / Survei
                </Link>
              </div>
            </div>
          </article>
        </section>

        <section className="rooms-section" aria-labelledby="facilities-heading">
          <div className="rooms-section-head">
            <p className="eyebrow">SPESIFIKASI FASILITAS</p>
            <h2 id="facilities-heading">Fasilitas Kamar &amp; Area Bersama</h2>
            <p className="section-lead">
              Setiap unit sudah dilengkapi perabot siap pakai serta akses area bersama dan sistem
              keamanan kos.
            </p>
          </div>

          <div className="rooms-facilities-grid">
            <div className="rooms-facility-card">
              <div className="rooms-facility-head">
                <BedDouble size={20} aria-hidden="true" />
                <h3>Fasilitas Kamar</h3>
              </div>
              <ul className="rooms-checklist">
                {KOST_ROOM_FACILITIES.map((facility) => (
                  <li key={facility}>
                    <Check size={16} aria-hidden="true" />
                    <span>{facility}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rooms-facility-card">
              <div className="rooms-facility-head">
                <ShieldCheck size={20} aria-hidden="true" />
                <h3>Fasilitas Bersama &amp; Keamanan</h3>
              </div>
              <ul className="rooms-checklist">
                {KOST_SHARED_FACILITIES.map((facility) => (
                  <li key={facility}>
                    <Check size={16} aria-hidden="true" />
                    <span>{facility}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="rooms-section" aria-labelledby="comparison-heading">
          <div className="rooms-section-head">
            <p className="eyebrow">CAKUPAN SEWA &amp; TATA TERTIB</p>
            <h2 id="comparison-heading">Termasuk Sewa vs Tidak Termasuk / Ketentuan</h2>
            <p className="section-lead">
              Penjelasan transparan mengenai komponen yang sudah masuk biaya sewa serta ketentuan
              yang perlu diketahui sebelum survei atau booking.
            </p>
          </div>

          <div className="rooms-table-wrap">
            <table className="rooms-comparison-table">
              <caption>
                Perbandingan komponen termasuk sewa dan tidak termasuk atau ketentuan penghuni di{' '}
                {KOST_INFO.name}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Kategori</th>
                  <th scope="col">Komponen &amp; Ketentuan</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {KOST_INCLUSIONS.map((item) => (
                  <tr key={item}>
                    <td>
                      <span className="rooms-table-tag included">Termasuk Sewa</span>
                    </td>
                    <td>{item}</td>
                    <td>
                      <span className="rooms-table-status included">
                        <Check size={15} aria-hidden="true" /> Termasuk dalam tarif sewa
                      </span>
                    </td>
                  </tr>
                ))}
                {KOST_EXCLUSIONS.map((item) => (
                  <tr key={item}>
                    <td>
                      <span className="rooms-table-tag excluded">Tidak Termasuk / Ketentuan</span>
                    </td>
                    <td>{item}</td>
                    <td>
                      <span className="rooms-table-status excluded">
                        <Info size={15} aria-hidden="true" /> Di luar sewa / tata tertib
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rooms-section" aria-labelledby="pricing-heading">
          <div className="rooms-section-head">
            <p className="eyebrow">TARIF &amp; KETENTUAN PEMBAYARAN</p>
            <h2 id="pricing-heading">Rincian Biaya Sewa, DP &amp; Uang Jaminan</h2>
            <p className="section-lead">
              Seluruh pembayaran dilakukan melalui {KOST_INFO.paymentMethod.toLowerCase()} tanpa
              biaya uang jaminan tambahan.
            </p>
          </div>

          <div className="rooms-pricing-grid">
            <dl className="rooms-fee-list">
              <div className="rooms-fee-item">
                <dt>Sewa 1 Bulan</dt>
                <dd className="tabular">
                  <strong>Rp {formatPrice(KOST_INFO.monthlyPrice)}</strong>
                  <span>Dibayar per bulan</span>
                </dd>
              </div>
              <div className="rooms-fee-item highlight">
                <dt>
                  Paket 3 Bulan{' '}
                  <em className="rooms-save-pill">
                    Hemat Rp {formatPrice(KOST_INFO.quarterlySavings)}
                  </em>
                </dt>
                <dd className="tabular">
                  <strong>Rp {formatPrice(KOST_INFO.quarterlyPrice)}</strong>
                  <span>Setara Rp {formatPrice(KOST_INFO.quarterlyMonthlyRate)} / bulan, dibayar sekaligus</span>
                </dd>
              </div>
              <div className="rooms-fee-item">
                <dt>DP Minimal</dt>
                <dd className="tabular">
                  <strong>Rp {formatPrice(KOST_INFO.minDp)}</strong>
                  <span>Boleh membayar lebih sesuai keinginan</span>
                </dd>
              </div>
              <div className="rooms-fee-item">
                <dt>Uang Jaminan</dt>
                <dd className="tabular">
                  <strong>Rp {formatPrice(KOST_INFO.securityDeposit)} / Tidak ada</strong>
                  <span>Tanpa biaya deposit di awal masuk</span>
                </dd>
              </div>
              <div className="rooms-fee-item">
                <dt>Metode Pembayaran</dt>
                <dd>
                  <strong>{KOST_INFO.paymentMethod}</strong>
                  <span>Konfirmasi bukti transfer langsung ke pengelola</span>
                </dd>
              </div>
            </dl>

            <aside className="rooms-dp-policy">
              <h3>Kebijakan DP &amp; Pembatalan</h3>
              <p>{KOST_INFO.dpPolicy}</p>
              <div className="rooms-dp-meta">
                <span>Jam Survei: {KOST_INFO.surveyDays}, {KOST_INFO.surveyHours}</span>
                <span>Penghuni: {KOST_INFO.segment} (maks. {KOST_INFO.maxOccupancy} orang/kamar)</span>
              </div>
              <Link className="button primary" to="/book">
                Ajukan Booking / Survei <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </aside>
          </div>
        </section>

        <section
          className="rooms-section"
          id="unit-availability"
          aria-labelledby="units-heading"
        >
          <div className="rooms-units-header">
            <div>
              <p className="eyebrow">DATA UNIT LANGSUNG</p>
              <h2 id="units-heading">Ketersediaan Unit Kamar</h2>
              <p className="section-lead">
                Seluruh unit bertipe sama: {KOST_INFO.roomType} ({KOST_INFO.roomSize}) · Rp{' '}
                {formatPrice(KOST_INFO.monthlyPrice)} / bulan.
              </p>
            </div>
            <span className={availabilityBadgeClass} aria-live="polite">
              {availabilityLabel}
            </span>
          </div>

          {isAllOccupied && (
            <div className="rooms-waitlist-banner" role="status">
              <div>
                <strong>Seluruh unit saat ini sedang terisi</strong>
                <p>
                  Anda tetap dapat mendaftar waitlist via WhatsApp agar pengelola segera mengabari
                  begitu ada kamar {KOST_INFO.roomType} yang kosong.
                </p>
              </div>
              <a
                className="button primary"
                href={buildPublicWhatsAppUrl('waitlist')}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} aria-hidden="true" /> Daftar Waitlist WhatsApp
              </a>
            </div>
          )}

          {loading && rooms.length === 0 ? (
            <div className="rooms-unit-grid" aria-busy="true">
              {[1, 2, 3].map((item) => (
                <div key={item} className="rooms-unit-card preview-skeleton">
                  <div className="skeleton-line short" />
                  <div className="skeleton-line medium" />
                  <div className="skeleton-line long" />
                </div>
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="preview-empty">
              <h3>Belum ada data unit yang ditampilkan</h3>
              <p>{availabilityLabel}. Hubungi pengelola via WhatsApp atau muat ulang data kamar.</p>
              <div className="preview-empty-actions">
                <a
                  className="button primary"
                  href={buildPublicWhatsAppUrl('inquiry')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={16} aria-hidden="true" /> Chat WhatsApp
                </a>
                <button type="button" className="button secondary" onClick={reload}>
                  <RefreshCw size={15} aria-hidden="true" /> Muat ulang
                </button>
              </div>
            </div>
          ) : (
            <div className="rooms-unit-grid">
              {sortedRooms.map((room) => {
                const isAvailable = room.status === 'AVAILABLE'

                return (
                  <article
                    key={room.id || room.number}
                    className={
                      isAvailable
                        ? 'rooms-unit-card is-available'
                        : 'rooms-unit-card is-occupied'
                    }
                  >
                    <div className="rooms-unit-top">
                      <h3>Kamar {room.number}</h3>
                      <span
                        className={
                          isAvailable
                            ? 'rooms-unit-status available'
                            : 'rooms-unit-status occupied'
                        }
                      >
                        {isAvailable ? 'Tersedia' : 'Terisi'}
                      </span>
                    </div>

                    <div className="rooms-unit-actions">
                      {isAvailable ? (
                        isFallback ? (
                          <Link className="button primary" to="/book">
                            Ajukan Booking <ArrowRight size={15} aria-hidden="true" />
                          </Link>
                        ) : (
                          <>
                            <Link className="button primary" to={`/book/${room.id}`}>
                              Booking <ArrowRight size={15} aria-hidden="true" />
                            </Link>
                            <Link className="button secondary" to={`/rooms/${room.id}`}>
                              Detail
                            </Link>
                          </>
                        )
                      ) : (
                        <span className="rooms-unit-occupied-note">Sedang dihuni</span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </PageFrame>
  )
}
