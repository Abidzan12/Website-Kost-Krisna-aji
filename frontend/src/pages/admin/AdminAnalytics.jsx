import { useState } from 'react'
import { Download, ExternalLink, RefreshCw } from 'lucide-react'
import { api, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'
import { AdminHeader, AdminPageLoading, EmptyState, Kpi } from '../../components/AdminUI'
import { useAdminData } from '../../hooks/useAdminData'
import { formatPrice } from '../../utils/format'

const streamlitBaseUrl = (
  import.meta.env.VITE_STREAMLIT_DASHBOARD_URL ||
  import.meta.env.VITE_STREAMLIT_URL ||
  ''
).trim()

export function AdminAnalytics() {
  const { data, loading, error, reload } = useAdminData('/analytics/summary')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  const exportCsv = async () => {
    setExporting(true)
    setExportError('')
    try {
      const response = await api.get('/analytics/export-csv', { responseType: 'blob' })
      const url = URL.createObjectURL(response.data)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'kost-krisna-aji-operasional.csv'
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (requestError) {
      setExportError(apiMessage(requestError, 'CSV belum dapat diunduh.'))
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <AdminPageLoading />

  const totalRooms = data?.total_rooms || 0
  const occupiedRooms = data?.occupied_rooms || 0
  const occupancy = totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0
  const totalBookings = data?.total_bookings || 0
  const approvedBookings = data?.approved_bookings || 0
  const conversionRate = totalBookings ? Math.round((approvedBookings / totalBookings) * 100) : 0

  const maxMonthly = Math.max(...(data?.monthly || []).map((item) => item.total), 1)
  const maxChannel = Math.max(...(data?.channels || []).map((item) => item.total), 1)
  const embedSrc = streamlitBaseUrl
    ? `${streamlitBaseUrl}${streamlitBaseUrl.includes('?') ? '&' : '?'}embed=true`
    : ''

  return (
    <>
      <AdminHeader
        breadcrumb="Kost Krisna Aji / Laporan"
        title="Analitik Ringkas"
        action={
          <>
            <button type="button" className="button secondary" onClick={reload}>
              <RefreshCw size={16} aria-hidden="true" /> Perbarui
            </button>
            <button type="button" className="button primary" disabled={exporting} onClick={exportCsv}>
              <Download size={16} aria-hidden="true" />{' '}
              {exporting ? 'Menyiapkan CSV...' : 'Unduh CSV'}
            </button>
          </>
        }
      />

      {(error || exportError) && <Alert>{error || exportError}</Alert>}

      <div className="kpi-grid analytics-kpis-compact">
        <Kpi
          label="Tingkat Okupansi"
          value={`${occupancy}%`}
          detail={`${occupiedRooms} dari ${totalRooms} kamar terisi`}
        />
        <Kpi
          label="Estimasi Pendapatan / Bulan"
          value={`Rp ${formatPrice(data?.active_monthly_revenue)}`}
          detail={`Sudah lunas: Rp ${formatPrice(data?.paid_monthly_revenue)}`}
        />
        <Kpi
          label="Konversi Pengajuan"
          value={`${conversionRate}%`}
          detail={`${approvedBookings} disetujui dari ${totalBookings} pengajuan`}
        />
      </div>

      <div className="admin-columns">
        <section className="admin-card">
          <div className="card-heading">
            <h2>Tren Sewa / Booking Bulanan</h2>
            <span>6 bulan terakhir</span>
          </div>
          {data?.monthly?.length ? (
            <div className="monthly-chart">
              {data.monthly
                .slice()
                .reverse()
                .map((item) => (
                  <div className="monthly-column" key={item.month}>
                    <span className="monthly-value tabular">{item.total}</span>
                    <div
                      className="monthly-bar"
                      style={{ height: `${Math.max(12, (item.total / maxMonthly) * 100)}%` }}
                      title={`${item.month}: ${item.total} pengajuan`}
                    />
                    <span>{item.month}</span>
                  </div>
                ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada data bulanan"
              detail="Grafik akan muncul otomatis setelah ada transaksi sewa."
            />
          )}
        </section>

        <section className="admin-card">
          <div className="card-heading">
            <h2>Efektivitas Kanal Promosi</h2>
            <span>Total pengajuan masuk</span>
          </div>
          {data?.channels?.length ? (
            <div className="channel-list">
              {data.channels.map((item) => (
                <div className="channel-row" key={item.promo_source}>
                  <span>{item.promo_source}</span>
                  <div>
                    <i style={{ width: `${Math.max(6, (item.total / maxChannel) * 100)}%` }} />
                  </div>
                  <strong className="tabular">{item.total}</strong>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada data kanal"
              detail="Sumber promosi muncul saat pengunjung mengirim pengajuan."
            />
          )}
        </section>
      </div>

      {streamlitBaseUrl && (
        <section className="admin-card">
          <div className="card-heading">
            <h2>Dasbor Lanjutan (Streamlit)</h2>
            <a href={streamlitBaseUrl} target="_blank" rel="noreferrer">
              Buka di tab baru <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="streamlit-frame-wrap">
            <iframe
              className="streamlit-frame"
              src={embedSrc}
              title="Dasbor Analitik Streamlit Kost Krisna Aji"
              loading="lazy"
            />
          </div>
        </section>
      )}
    </>
  )
}
