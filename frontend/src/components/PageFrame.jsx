import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, BedDouble, Clock, MapPin, Menu, MessageCircle, X } from 'lucide-react'
import { KOST_INFO } from '../data/rooms'
import { buildPublicWhatsAppUrl, KOST_WHATSAPP_DISPLAY } from '../utils/whatsapp'
import { ChatbotWidget } from './ChatbotWidget'

function Header() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <header className="site-header">
      <Link className="brand" to="/" onClick={close}>
        <span className="brand-mark">
          <BedDouble size={20} aria-hidden="true" />
        </span>
        <span>
          {KOST_INFO.name}
          <small>Kost Khusus Putra · Sleman</small>
        </span>
      </Link>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={open}
        aria-label={open ? 'Tutup menu' : 'Buka menu'}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>

      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Navigasi utama">
        <Link
          className={location.pathname === '/' ? 'current' : ''}
          aria-current={location.pathname === '/' ? 'page' : undefined}
          to="/"
          onClick={close}
        >
          Beranda
        </Link>
        <Link
          className={location.pathname.startsWith('/rooms') ? 'current' : ''}
          aria-current={location.pathname.startsWith('/rooms') ? 'page' : undefined}
          to="/rooms"
          onClick={close}
        >
          Kamar
        </Link>
        <Link
          className={location.pathname === '/lokasi' ? 'current' : ''}
          aria-current={location.pathname === '/lokasi' ? 'page' : undefined}
          to="/lokasi"
          onClick={close}
        >
          Lokasi
        </Link>
        <Link
          className={location.pathname.startsWith('/book') ? 'nav-cta current' : 'nav-cta'}
          aria-current={location.pathname.startsWith('/book') ? 'page' : undefined}
          to="/book"
          onClick={close}
        >
          Booking / Survei <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </nav>
    </header>
  )
}

export function PageFrame({ children, chatOpen, onChatOpenChange }) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Lewati ke konten utama
      </a>
      <Header />
      <main id="main-content">{children}</main>
      <ChatbotWidget open={chatOpen} onOpenChange={onChatOpenChange} />
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="brand" to="/">
              <span className="brand-mark">
                <BedDouble size={20} aria-hidden="true" />
              </span>
              <span>
                {KOST_INFO.name}
                <small>Kost Khusus Putra · Sleman</small>
              </span>
            </Link>
            <span className="footer-badge">{KOST_INFO.segment}</span>
            <p className="footer-summary">
              {KOST_INFO.totalUnits} kamar {KOST_INFO.roomType} ({KOST_INFO.roomSize}) dengan Wi-Fi
              50 Mbps, akses penghuni 24 jam, CCTV 24 jam, serta parkir motor dan mobil.
            </p>
            <p className="footer-copyright">© 2026 {KOST_INFO.name}</p>
          </div>

          <div className="footer-col">
            <h2>Navigasi</h2>
            <ul className="footer-nav-list">
              <li>
                <Link to="/">Beranda</Link>
              </li>
              <li>
                <Link to="/rooms">Kamar</Link>
              </li>
              <li>
                <Link to="/lokasi">Lokasi</Link>
              </li>
              <li>
                <Link to="/book">Booking / Survei</Link>
              </li>
              <li>
                <Link className="footer-admin-link" to="/admin/login">
                  Admin Login
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h2>Kontak &amp; Survei</h2>
            <ul className="footer-info-list">
              <li>
                <a
                  href={buildPublicWhatsAppUrl('inquiry')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-wa-link"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>WhatsApp: {KOST_WHATSAPP_DISPLAY}</span>
                </a>
              </li>
              <li>
                <MapPin size={16} aria-hidden="true" />
                <span>{KOST_INFO.addressFull}</span>
              </li>
              <li>
                <Clock size={16} aria-hidden="true" />
                <span>
                  Jam survei: {KOST_INFO.surveyDays}, {KOST_INFO.surveyHours}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
