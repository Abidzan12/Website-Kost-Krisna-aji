import { Link } from 'react-router-dom'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { Alert } from '../../components/Alert'
import {
  AdminHeader,
  AdminPageLoading,
  DataTable,
  EmptyState,
  Kpi,
  StatusBadge,
} from '../../components/AdminUI'
import { useAdminData } from '../../hooks/useAdminData'

export function AdminDashboard() {
  const { data, loading, error, reload } = useAdminData('/dashboard/summary')
  if (loading) return <AdminPageLoading />

  const occupancyPercent = data?.total_rooms
    ? Math.round((data.occupied_rooms / data.total_rooms) * 100)
    : 0
  const maxChannel = Math.max(...(data?.channels || []).map((item) => item.total), 1)

  return (
    <>
      <AdminHeader
        breadcrumb="Kost Krisna Aji / Operasional"
        title="Ringkasan"
        action={
          <button type="button" className="button secondary" onClick={reload}>
            <RefreshCw size={16} aria-hidden="true" /> Perbarui data
          </button>
        }
      />

      {error && <Alert>{error}</Alert>}

      <section className="occupancy-strip">
        <div>
          <span>Okupansi</span>
          <strong>{occupancyPercent}%</strong>
        </div>
        <div className="occupancy-track">
          <span style={{ width: `${occupancyPercent}%` }} />
        </div>
        <small>
          {data?.occupied_rooms || 0} dari {data?.total_rooms || 0} kamar terisi
        </small>
      </section>

      <div className="kpi-grid">
        <Kpi label="Seluruh kamar" value={data?.total_rooms} />
        <Kpi label="Kamar tersedia" value={data?.available_rooms} />
        <Kpi label="Kamar terisi" value={data?.occupied_rooms} />
        <Kpi label="Pengajuan menunggu" value={data?.pending_bookings} />
      </div>

      <div className="admin-columns">
        <section className="admin-card">
          <div className="card-heading">
            <h2>Pengajuan terbaru</h2>
            <Link to="/admin/bookings">
              Semua pengajuan <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <DataTable
            columns={['Kode', 'Pemohon', 'Kamar', 'Status']}
            rows={(data?.recent_bookings || []).slice(0, 6).map((item) => [
              item.booking_code,
              <>
                <strong>{item.applicant_name}</strong>
                <small>{item.booking_type === 'SURVEY' ? 'Survei lokasi' : 'Booking kamar'}</small>
              </>,
              item.room_number,
              <StatusBadge value={item.status} key={item.id} />,
            ])}
          />
        </section>

        <section className="admin-card">
          <div className="card-heading">
            <h2>Jatuh tempo mendatang</h2>
            <Link to="/admin/tenants">
              Kelola penyewa <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <DataTable
            columns={['Penyewa', 'Kamar', 'Jatuh tempo', 'Pembayaran']}
            rows={(data?.due_tenants || []).map((item) => [
              item.tenant_name,
              item.room_number,
              String(item.due_date).slice(0, 10),
              <StatusBadge value={item.payment_status} key={`pay-${item.id}`} />,
            ])}
          />
        </section>
      </div>

      <section className="admin-card">
        <div className="card-heading">
          <h2>Sumber pengajuan</h2>
          <span>Distribusi semua booking</span>
        </div>
        {(data?.channels || []).length ? (
          <div className="channel-list">
            {data.channels.map((item) => (
              <div className="channel-row" key={item.promo_source}>
                <span>{item.promo_source}</span>
                <div>
                  <i style={{ width: `${Math.max(5, (item.total / maxChannel) * 100)}%` }} />
                </div>
                <strong>{item.total}</strong>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Belum ada data kanal"
            detail="Sumber promosi akan muncul setelah pengunjung mengirim booking."
          />
        )}
      </section>
    </>
  )
}
