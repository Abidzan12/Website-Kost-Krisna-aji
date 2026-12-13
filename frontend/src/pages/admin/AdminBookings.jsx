import { useState } from 'react'
import { MessageCircle, RefreshCw } from 'lucide-react'
import { api, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'
import { AdminHeader, AdminPageLoading, DataTable, StatusBadge } from '../../components/AdminUI'
import { WhatsAppTemplateModal } from '../../components/WhatsAppTemplateModal'
import { useAdminData } from '../../hooks/useAdminData'
import { getBookingWhatsAppTemplates } from '../../utils/whatsapp'

function defaultTemplateForBooking(booking) {
  if (booking?.status === 'REJECTED') return 'booking_reject'
  if (booking?.booking_type === 'SURVEY') return 'survey_confirm'
  return 'booking_approve'
}

export function AdminBookings() {
  const { data, loading, error, reload } = useAdminData('/bookings')
  const [working, setWorking] = useState('')
  const [actionState, setActionState] = useState({ error: '', success: '' })
  const [filter, setFilter] = useState('ALL')
  const [waBooking, setWaBooking] = useState(null)

  const update = async (id, status) => {
    setWorking(id)
    setActionState({ error: '', success: '' })
    try {
      const response = await api.patch(`/bookings/${id}/status`, { status })
      await reload()
      setActionState({
        error: '',
        success: response.data?.message || 'Status pengajuan diperbarui.',
      })
    } catch (requestError) {
      setActionState({ error: apiMessage(requestError), success: '' })
    } finally {
      setWorking('')
    }
  }

  if (loading) return <AdminPageLoading />

  const visibleBookings = (data || []).filter((item) => filter === 'ALL' || item.status === filter)

  return (
    <>
      <AdminHeader
        breadcrumb="Operasional / Booking"
        title="Pengajuan"
        action={
          <button type="button" className="button secondary" onClick={reload}>
            <RefreshCw size={16} aria-hidden="true" /> Perbarui data
          </button>
        }
      />

      {(error || actionState.error) && <Alert>{error || actionState.error}</Alert>}
      {actionState.success && <Alert type="success">{actionState.success}</Alert>}

      <section className="admin-card">
        <div className="table-toolbar">
          <div className="filter-tabs">
            {[
              ['ALL', 'Semua'],
              ['PENDING', 'Menunggu'],
              ['APPROVED', 'Disetujui'],
              ['REJECTED', 'Ditolak'],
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
          <span>{visibleBookings.length} pengajuan</span>
        </div>

        <DataTable
          columns={['Kode', 'Pemohon', 'Tipe', 'Kamar', 'Tanggal', 'Status', 'Aksi']}
          rows={visibleBookings.map((item) => [
            item.booking_code,
            <>
              <strong>{item.applicant_name}</strong>
              <small>{item.whatsapp_number}</small>
            </>,
            <StatusBadge value={item.booking_type} key={`type-${item.id}`} />,
            `Kamar ${item.room_number}`,
            String(item.planned_date).slice(0, 10),
            <StatusBadge value={item.status} key={`status-${item.id}`} />,
            <div className="action-row" key={`action-${item.id}`}>
              <button
                type="button"
                className="small-button wa-trigger"
                onClick={() => setWaBooking(item)}
              >
                <MessageCircle size={13} aria-hidden="true" /> Template WA
              </button>
              {item.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    className="small-button approve"
                    disabled={working === item.id}
                    onClick={() => update(item.id, 'APPROVED')}
                  >
                    {working === item.id
                      ? 'Memproses...'
                      : item.booking_type === 'SURVEY'
                        ? 'Setujui Survei'
                        : 'Setujui Sewa'}
                  </button>
                  <button
                    type="button"
                    className="small-button reject"
                    disabled={working === item.id}
                    onClick={() => update(item.id, 'REJECTED')}
                  >
                    Tolak
                  </button>
                </>
              )}
            </div>,
          ])}
        />
      </section>

      {waBooking && (
        <WhatsAppTemplateModal
          key={waBooking.id}
          open={Boolean(waBooking)}
          onClose={() => setWaBooking(null)}
          recipientName={`${waBooking.applicant_name} (${waBooking.booking_code})`}
          recipientPhone={waBooking.whatsapp_number}
          templates={getBookingWhatsAppTemplates(waBooking)}
          defaultTemplateId={defaultTemplateForBooking(waBooking)}
        />
      )}
    </>
  )
}
