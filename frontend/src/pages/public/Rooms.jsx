import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, RefreshCw, Search } from 'lucide-react'
import { Alert } from '../../components/Alert'
import { PageFrame } from '../../components/PageFrame'
import { RoomPhoto } from '../../components/RoomPhoto'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice } from '../../utils/format'

function RoomCard({ room }) {
  return (
    <article className="room-card">
      <Link to={`/rooms/${room.id}`} className="room-image">
        <RoomPhoto src={room.image} alt={`Interior kamar ${room.number}`} roomNumber={room.number} />
        <span className={`status ${room.status.toLowerCase()}`}>
          {room.status === 'AVAILABLE' ? 'Tersedia' : 'Terisi'}
        </span>
      </Link>
      <div className="room-content">
        <div className="room-title">
          <div>
            <span>{room.number}</span>
            <h2>{room.type}</h2>
          </div>
          <strong>
            Rp {formatPrice(room.price)}
            <small>/ bulan</small>
          </strong>
        </div>
        <p className="room-meta">
          {room.size} <span>·</span> {room.features[2] || 'Fasilitas lengkap'}
        </p>
        <div className="feature-list">
          {room.features.slice(0, 3).map((feature) => (
            <span key={feature}>
              <Check size={14} aria-hidden="true" />
              {feature}
            </span>
          ))}
        </div>
        <Link className="room-button" to={`/rooms/${room.id}`}>
          Lihat detail <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

export function Rooms() {
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const { rooms, summary, loading, error, reload } = useRooms({ status: filter, search })

  return (
    <PageFrame>
      <section className="catalog-intro">
        <div>
          <h1>Katalog kamar Kost Krisna Aji</h1>
        </div>
        <p>
          Informasi harga, ukuran, dan fasilitas setiap kamar tersedia di sini. Kamar yang
          berstatus tersedia dapat diajukan untuk survei atau booking.
        </p>
      </section>

      <section className="catalog-list">
        {error && <Alert type="info">{error}</Alert>}

        <div className="filter-bar">
          <div className="filter-tabs" role="group" aria-label="Filter status kamar">
            {[
              ['ALL', 'Semua'],
              ['AVAILABLE', 'Tersedia'],
              ['OCCUPIED', 'Terisi'],
            ].map(([key, label]) => (
              <button
                type="button"
                className={filter === key ? 'active' : ''}
                key={key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="filter-controls">
            <label className="search-field">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nomor atau tipe kamar"
                aria-label="Cari nomor atau tipe kamar"
              />
            </label>
            <span className="tabular">
              {loading ? 'Memuat...' : `${rooms.length} kamar · ${summary.available} tersedia`}
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={reload}
              aria-label="Muat ulang daftar kamar"
            >
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {rooms.length ? (
          <div className="room-grid">
            {rooms.map((room) => (
              <RoomCard room={room} key={room.id} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <strong>Tidak ada kamar yang cocok dengan filter atau kata kunci pencarian</strong>
          </div>
        )}
      </section>
    </PageFrame>
  )
}
