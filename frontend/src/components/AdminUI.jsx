import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, BedDouble, ExternalLink, LayoutDashboard, LogOut } from 'lucide-react'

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

export function AdminLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const logout = () => {
    localStorage.removeItem('kka_admin_token')
    navigate('/admin/login')
  }

  return (
    <div className="admin-shell">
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
          <Link
            className={location.pathname === '/admin/dashboard' ? 'active' : ''}
            to="/admin/dashboard"
          >
            <LayoutDashboard size={17} aria-hidden="true" /> Dashboard
          </Link>
          <Link
            className={location.pathname.includes('/bookings') ? 'active' : ''}
            to="/admin/bookings"
          >
            Pengajuan
          </Link>
          <Link className={location.pathname.includes('/rooms') ? 'active' : ''} to="/admin/rooms">
            Kamar
          </Link>
          <Link
            className={location.pathname.includes('/tenants') ? 'active' : ''}
            to="/admin/tenants"
          >
            Penyewa
          </Link>
          <Link
            className={location.pathname.includes('/analytics') ? 'active' : ''}
            to="/admin/analytics"
          >
            <BarChart3 size={17} aria-hidden="true" /> Analytics
          </Link>
        </nav>

        <Link className="admin-public-link" to="/" target="_blank">
          Lihat website <ExternalLink size={15} aria-hidden="true" />
        </Link>
        <button type="button" className="logout-button" onClick={logout}>
          <LogOut size={17} aria-hidden="true" /> Keluar
        </button>
      </aside>
      <main className="admin-main">{children}</main>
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

export function Kpi({ label, value }) {
  return (
    <div className="kpi-card">
      <span>{label}</span>
      <strong>{value ?? '—'}</strong>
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
                <td key={cellIndex}>{cell}</td>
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
