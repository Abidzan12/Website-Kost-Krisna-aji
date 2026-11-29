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

  const occupancy = data?.total_rooms
    ? Math.round((data.occupied_rooms / data.total_rooms) * 100)
    : 0
  const maxMonthly = Math.max(...(data?.monthly || []).map((item) => item.total), 1)
  const maxChannel = Math.max(...(data?.channels || []).map((item) => item.total), 1)
  const embedSrc = streamlitBaseUrl
    ? `${streamlitBaseUrl}${streamlitBaseUrl.includes('?') ? '&' : '?'}embed=true`
    : ''

  return (
    <>
      <AdminHeader
        breadcrumb="Kost Krisna Aji / Laporan"
        title="Analytics"
        action={
          <>
            <button type="button" className="button secondary" onClick={reload}>
              <RefreshCw size={16} aria-hidden="true" /> Perbarui
            </button>
            <button type="button" className="button primary" disabled={exporting} onClick={exportCsv}>
              <Download size={16} aria-hidden="true" />{' '}
              {exporting ? 'Menyiapkan CSV...' : 'Unduh CSV Operasional'}
            </button>
          </>
        }
      />

      {(error || exportError) && <Alert>{error || exportError}</Alert>}

      <div className="kpi-grid analytics-kpis">
        <Kpi label="Okupansi" value={`${occupancy}%`} />
        <Kpi
          label="Pendapatan aktif / bulan"
          value={`Rp ${formatPrice(data?.active_monthly_revenue)}`}
        />
        <Kpi label="Booking disetujui" value={data?.approved_bookings} />
        <Kpi label="Total pengajuan" value={data?.total_bookings} />
      </div>

      <div className="admin-columns">
        <section className="admin-card">
          <div className="card-heading">
            <h2>Konversi pengajuan</h2>
            <span>Semua waktu</span>
          </div>
          <div className="conversion-list">
            <div>
              <span>Disetujui</span>
              <strong>{data?.approved_bookings || 0}</strong>
            </div>
            <div>
              <span>Menunggu</span>
              <strong>{data?.pending_bookings || 0}</strong>
            </div>
            <div>
              <span>Ditolak</span>
              <strong>{data?.rejected_bookings || 0}</strong>
            </div>
          </div>
        </section>

        <section className="admin-card">
          <div className="card-heading">
            <h2>Pengajuan per bulan</h2>
            <span>6 bulan terakhir</span>
          </div>
          {data?.monthly?.length ? (
            <div className="monthly-chart">
              {data.monthly
                .slice()
                .reverse()
                .map((item) => (
                  <div className="monthly-column" key={item.month}>
                    <div
                      className="monthly-bar"
                      style={{ height: `${Math.max(10, (item.total / maxMonthly) * 100)}%` }}
                      title={`${item.total} pengajuan`}
                    />
                    <span>{item.month.slice(5)}</span>
                  </div>
                ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada pengajuan"
              detail="Grafik akan muncul setelah ada data booking."
            />
          )}
        </section>
      </div>

      <section className="admin-card">
        <div className="card-heading">
          <h2>Kanal promosi</h2>
          <span>Jumlah pengajuan masuk</span>
        </div>
        {data?.channels?.length ? (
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

      <section className="admin-card">
        <div className="card-heading">
          <h2>Dasbor Streamlit (Data Science)</h2>
          {streamlitBaseUrl ? (
            <a href={streamlitBaseUrl} target="_blank" rel="noreferrer">
              Buka di tab baru <ExternalLink size={14} aria-hidden="true" />
            </a>
          ) : (
            <span>Belum terhubung</span>
          )}
        </div>

        {streamlitBaseUrl ? (
          <div className="streamlit-frame-wrap">
            <iframe
              className="streamlit-frame"
              src={embedSrc}
              title="Dasbor Analitik Streamlit Kost Krisna Aji"
              loading="lazy"
            />
          </div>
        ) : (
          <Alert type="info">
            URL dasbor Streamlit (<code>VITE_STREAMLIT_DASHBOARD_URL</code>) belum diatur. Gunakan
            tombol <strong>Unduh CSV Operasional</strong> di kanan atas untuk mengunggah data
            terbaru ke aplikasi Streamlit tim Data Science.
          </Alert>
        )}
      </section>
    </>
  )
}
