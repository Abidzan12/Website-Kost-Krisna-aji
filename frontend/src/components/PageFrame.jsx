import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, BedDouble, Menu, MessageCircle, X } from 'lucide-react'
import { ChatbotWidget } from './ChatbotWidget'
import { buildPublicWhatsAppUrl, KOST_WHATSAPP_DISPLAY } from '../utils/whatsapp'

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
          Kost Krisna Aji
          <small>Hunian nyaman di Sleman</small>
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
          Tentang kami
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
        <Link className="nav-cta" to="/admin/login" onClick={close}>
          Kelola <ArrowRight size={16} aria-hidden="true" />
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
      <footer>
        <Link className="brand" to="/">
          <span className="brand-mark">
            <BedDouble size={20} aria-hidden="true" />
          </span>
          <span>
            Kost Krisna Aji
            <small>Hunian nyaman di Sleman</small>
          </span>
        </Link>
        <div className="footer-contact">
          <a
            href={buildPublicWhatsAppUrl('inquiry')}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-wa-link"
          >
            <MessageCircle size={15} aria-hidden="true" />
            WhatsApp: {KOST_WHATSAPP_DISPLAY}
          </a>
          <span>Jl. Kaliurang, Dayu, Sleman</span>
          <span>© 2026 Kost Krisna Aji</span>
        </div>
      </footer>
    </div>
  )
}
