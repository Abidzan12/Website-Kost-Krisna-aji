import { useState } from 'react'
import { Film } from 'lucide-react'
import { KOST_GALLERY } from '../data/rooms'

export function RoomPhoto({ src, alt, roomNumber = '', style }) {
  const [failedSrc, setFailedSrc] = useState('')
  const failed = Boolean(src) && failedSrc === src

  if (!src || failed) {
    return (
      <svg
        className="room-photo"
        viewBox="0 0 640 420"
        role="img"
        aria-label={alt || `Ilustrasi kamar ${roomNumber}`}
      >
        <rect width="640" height="420" fill="#eae6dc" />
        <rect x="0" y="290" width="640" height="130" fill="#d4cab8" />
        <rect x="52" y="54" width="210" height="186" fill="#faf8f1" />
        <rect x="66" y="68" width="182" height="158" fill="#c7d4ce" />
        <path d="M157 68v158M66 147h182" stroke="#faf8f1" strokeWidth="8" />
        <rect x="308" y="220" width="276" height="106" fill="#71818a" />
        <rect x="296" y="226" width="300" height="28" fill="#f5f0e6" />
        <rect x="320" y="236" width="100" height="26" fill="#faf8f1" />
        <rect x="426" y="236" width="108" height="26" fill="#e6ddd0" />
        <rect x="284" y="326" width="324" height="16" fill="#766956" />
      </svg>
    )
  }

  return (
    <img
      className="room-photo"
      src={src}
      alt={alt}
      style={style}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}

export function RoomGallery({ items, roomNumber = 'Standard AC' }) {
  const gallery = Array.isArray(items) && items.length > 0 ? items : KOST_GALLERY
  const [activeIndex, setActiveIndex] = useState(0)
  const safeIndex = activeIndex < gallery.length ? activeIndex : 0
  const active = gallery[safeIndex]

  return (
    <div className="single-room-media">
      <div className="single-room-stage">
        {active.type === 'video' ? (
          <video key={active.url} className="detail-video" src={active.url} controls playsInline />
        ) : (
          <RoomPhoto
            key={active.url}
            src={active.url}
            alt={active.alt || `Interior kamar ${roomNumber} Kost Krisna Aji`}
            roomNumber={roomNumber}
            style={active.position ? { objectPosition: active.position } : undefined}
          />
        )}
        {active.label && (
          <span key={active.label} className="single-room-caption">
            {active.label}
          </span>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="single-room-thumbs" role="group" aria-label="Galeri foto Kost Krisna Aji">
          {gallery.map((item, index) => (
            <button
              key={`${item.url}-${index}`}
              type="button"
              className={index === safeIndex ? 'single-room-thumb active' : 'single-room-thumb'}
              aria-pressed={index === safeIndex}
              aria-label={item.label ? `Lihat foto ${item.label}` : `Lihat media ${index + 1}`}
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
                <img
                  src={item.url}
                  alt=""
                  loading="lazy"
                  style={item.position ? { objectPosition: item.position } : undefined}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
