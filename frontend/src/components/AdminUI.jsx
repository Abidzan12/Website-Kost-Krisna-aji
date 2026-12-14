import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BedDouble,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Users,
} from 'lucide-react'

const STATUS_LABELS = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
  ACTIVE: 'Aktif',
  ENDED: 'Selesai',
  PAID: 'Lunas',
  DUE_SOON: 'Segera jatuh tempo',
  OVERDUE: 'Menunggak',
  AVAILABLE: 'Tersedia',
  OCCUPIED: 'Terisi',
  SURVEY: 'Survei lokasi',
  BOOKING: 'Booking kamar',
}

const NAV_ITEMS = [
  {
    to: '/admin/dashboard',
    label: 'Dashboard',
    shortLabel: 'Ringkas',
    icon: LayoutDashboard,
    match: (pathname) => pathname === '/admin/dashboard',
  },
  {
    to: '/admin/bookings',
    label: 'Pengajuan',
    shortLabel: 'Booking',
    icon: ClipboardList,
    match: (pathname) => pathname.includes('/bookings'),
  },
  {
    to: '/admin/rooms',
    label: 'Kamar',
    shortLabel: 'Kamar',
    icon: BedDouble,
    match: (pathname) => pathname.includes('/rooms'),
  },
  {
    to: '/admin/tenants',
    label: 'Penyewa',
    shortLabel: 'Penyewa',
    icon: Users,
    match: (pathname) => pathname.includes('/tenants'),
  },
  {
    to: '/admin/analytics',
    label: 'Analytics',
    shortLabel: 'Analitik',
    icon: BarChart3,
    match: (pathname) => pathname.includes('/analytics'),
  },
]

export function AdminLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const logout = () => {
    localStorage.removeItem('kka_admin_token')
    navigate('/admin/login')
  }

  return (
    <div className="admin-shell">
      <header className="admin-mobile-header">
        <Link className="brand" to="/admin/dashboard">
          <span className="brand-mark">
            <BedDouble size={18} aria-hidden="true" />
          </span>
          <span>
            Kost Krisna Aji
            <small>Area pengelola</small>
          </span>
        </Link>
        <div className="admin-mobile-actions">
          <Link
            className="admin-mobile-icon-btn"
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Lihat website"
            title="Lihat website"
          >
            <ExternalLink size={18} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="admin-mobile-icon-btn danger"
            onClick={logout}
            aria-label="Keluar dari area pengelola"
            title="Keluar"
          >
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      <aside className="admin-sidebar">
        <Link className="brand" to="/admin/dashboard">
          <span className="brand-mark">
            <BedDouble size={20} aria-hidden="true" />
          </span>
          <span>
            Kost Krisna Aji
            <small>Area pengelola</small>
          </span>
        </Link>

        <nav aria-label="Navigasi admin">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = item.match(location.pathname)
            return (
              <Link
                key={item.to}
                className={active ? 'active' : ''}
                aria-current={active ? 'page' : undefined}
                to={item.to}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <Link className="admin-public-link" to="/" target="_blank" rel="noopener noreferrer">
          Lihat website <ExternalLink size={15} aria-hidden="true" />
        </Link>
        <button type="button" className="logout-button" onClick={logout}>
          <LogOut size={17} aria-hidden="true" /> Keluar
        </button>
      </aside>

      <main className="admin-main">{children}</main>

      <nav className="admin-bottom-nav" aria-label="Navigasi cepat admin">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = item.match(location.pathname)
          return (
            <Link
              key={item.to}
              className={active ? 'admin-bottom-tab active' : 'admin-bottom-tab'}
              aria-current={active ? 'page' : undefined}
              to={item.to}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}

export function ProtectedAdmin({ children }) {
  return localStorage.getItem('kka_admin_token') ? (
    <AdminLayout>{children}</AdminLayout>
  ) : (
    <Navigate to="/admin/login" replace />
  )
}

export function AdminHeader({ breadcrumb, title, action }) {
  return (
    <header className="admin-page-header">
      <div>
        {breadcrumb && <p className="admin-breadcrumb">{breadcrumb}</p>}
        <h1>{title}</h1>
      </div>
      {action && <div className="admin-header-actions">{action}</div>}
    </header>
  )
}

export function AdminPageLoading() {
  return (
    <div className="loading-page" aria-busy="true" aria-label="Memuat data">
      <div className="skeleton-line wide" />
      <div className="skeleton-line medium" />
      <div className="skeleton-grid">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="skeleton-block" key={index} />
        ))}
      </div>
      <div className="skeleton-table" />
    </div>
  )
}

export function Kpi({ label, value, detail }) {
  return (
    <div className="kpi-card">
      <span>{label}</span>
      <strong>{value ?? '—'}</strong>
      {detail && <small>{detail}</small>}
    </div>
  )
}

export function EmptyState({ title, detail }) {
  return (
    <div className="table-empty">
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  )
}

export function StatusBadge({ value }) {
  const normalized = String(value || '').toLowerCase()
  return <span className={`table-status ${normalized}`}>{STATUS_LABELS[value] || value}</span>
}

export function DataTable({ columns, rows }) {
  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  data-label={columns[cellIndex]}
                  className={columns[cellIndex] === 'Aksi' ? 'table-cell-actions' : undefined}
                >
                  <div className="table-cell-value">{cell}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="table-empty">Belum ada data.</p>
  )
}
