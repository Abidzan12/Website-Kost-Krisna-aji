import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Film } from 'lucide-react'
import { PageFrame } from '../../components/PageFrame'
import { RoomPhoto } from '../../components/RoomPhoto'
import { KOST_GALLERY } from '../../data/rooms'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice } from '../../utils/format'

export function RoomDetail() {
  const { roomId } = useParams()
  const { rooms, loading } = useRooms()
  const room = rooms.find((item) => item.id === roomId)
  const [activeIndex, setActiveIndex] = useState(0)

  if (loading && !room) {
    return (
      <PageFrame>
        <section className="empty-state">Memuat detail kamar...</section>
      </PageFrame>
    )
  }

  if (!room) return <Navigate to="/rooms" replace />

  const gallery =
    Array.isArray(room.media) && room.media.length > 0
      ? room.media
      : KOST_GALLERY
  const safeIndex = activeIndex < gallery.length ? activeIndex : 0
  const activeMedia = gallery[safeIndex]

  return (
    <PageFrame>
      <section className="detail-top">
        <Link className="back-link" to="/rooms">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali ke katalog
        </Link>
        <div className="detail-grid">
          <div className="detail-gallery">
            <div className="detail-image">
              {activeMedia.type === 'video' ? (
                <video
                  key={activeMedia.url}
                  className="detail-video"
                  src={activeMedia.url}
                  controls
                  playsInline
                />
              ) : (
                <RoomPhoto
                  src={activeMedia.url}
                  alt={activeMedia.alt || `Interior kamar ${room.number}`}
                  roomNumber={room.number}
                  style={activeMedia.position ? { objectPosition: activeMedia.position } : undefined}
                />
              )}
            </div>

            {gallery.length > 1 && (
              <div className="detail-thumbs" role="group" aria-label="Galeri foto dan video kamar">
                {gallery.map((item, index) => (
                  <button
                    key={`${item.url}-${index}`}
                    type="button"
                    className={index === safeIndex ? 'detail-thumb active' : 'detail-thumb'}
                    aria-label={
                      item.type === 'video'
                        ? `Putar video kamar ${index + 1}`
                        : `Lihat foto kamar ${index + 1}`
                    }
                    onClick={() => setActiveIndex(index)}
                  >
                    {item.type === 'video' ? (
                      <>
                        <video src={item.url} muted playsInline preload="metadata" />
                        <span className="detail-thumb-video">
                          <Film size={12} aria-hidden="true" />
                        </span>
                      </>
                    ) : (
                      <img src={item.url} alt="" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="detail-copy">
            <p className="detail-meta-inline">
              Kamar {room.number} · {room.status === 'AVAILABLE' ? 'Tersedia' : 'Sedang terisi'}
            </p>
            <h1>{room.type}</h1>
            <p className="detail-description">{room.description}</p>
            <div className="price-line">
              <strong>Rp {formatPrice(room.price)}</strong>
              <span>/ bulan</span>
            </div>
            <dl className="room-specs">
              <div>
                <dt>Ukuran</dt>
                <dd>{room.size}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{room.status === 'AVAILABLE' ? 'Tersedia' : 'Terisi'}</dd>
              </div>
            </dl>
            {room.status === 'AVAILABLE' ? (
              <Link className="button primary detail-cta" to={`/book/${room.id}`}>
                Ajukan survei / booking <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <p className="occupied-note">
                Kamar ini sedang dihuni. Silakan pilih kamar lain yang berstatus tersedia.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="detail-facilities">
        <div>
          <h2>Fasilitas yang tersedia di kamar</h2>
        </div>
        <div className="detail-feature-list">
          {room.features.map((feature) => (
            <span key={feature}>
              <Check size={17} aria-hidden="true" />
              {feature}
            </span>
          ))}
        </div>
      </section>
    </PageFrame>
  )
}
