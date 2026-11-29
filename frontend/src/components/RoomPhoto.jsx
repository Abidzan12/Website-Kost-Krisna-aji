import { useState } from 'react'

export function RoomPhoto({ src, alt, roomNumber = '' }) {
  const [failed, setFailed] = useState(false)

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
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
