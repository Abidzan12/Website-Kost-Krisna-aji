import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { api, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'
import { AdminHeader, AdminPageLoading, DataTable, StatusBadge } from '../../components/AdminUI'
import { useAdminData } from '../../hooks/useAdminData'
import { addMonthsIso, todayIso } from '../../utils/format'

function TenantForm({ onSaved, onCancel }) {
  const { data, loading, error } = useAdminData('/rooms')
  const availableRooms = (data?.rooms || []).filter((room) => room.status === 'AVAILABLE')
  const initialEntry = todayIso()

  const [form, setForm] = useState({
    room_id: '',
    tenant_name: '',
    whatsapp_number: '',
    entry_date: initialEntry,
    due_date: addMonthsIso(initialEntry, 1),
    rent_amount: 0,
    payment_status: 'PAID',
  })
  const [state, setState] = useState({ loading: false, error: '' })

  const submit = async (event) => {
    event.preventDefault()
    setState({ loading: true, error: '' })
    try {
      await api.post('/tenants', { ...form, rent_amount: Number(form.rent_amount) })
      onSaved()
    } catch (requestError) {
      setState({ loading: false, error: apiMessage(requestError) })
    }
  }

  return (
    <section className="admin-card form-card">
      <h2>Catat penyewa baru</h2>
      {(error || state.error) && <Alert>{error || state.error}</Alert>}
      {!loading && !availableRooms.length && (
        <Alert type="info">Tidak ada kamar tersedia. Perbarui status kamar terlebih dahulu.</Alert>
      )}
      <form className="inline-form" onSubmit={submit}>
        <div className="form-row">
          <label>
            Kamar
            <select
              required
              value={form.room_id}
              onChange={(event) => {
                const selected = availableRooms.find((room) => room.id === event.target.value)
                setForm({
                  ...form,
                  room_id: event.target.value,
                  rent_amount: selected?.price_monthly || 0,
                })
              }}
            >
              <option value="">Pilih kamar tersedia</option>
              {availableRooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.room_number} · {room.room_type}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nama penyewa
            <input
              required
              minLength="3"
              value={form.tenant_name}
              onChange={(event) => setForm({ ...form, tenant_name: event.target.value })}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            WhatsApp
            <input
              required
              pattern="^(\+62|62|0)8[1-9][0-9]{7,11}$"
              value={form.whatsapp_number}
              onChange={(event) => setForm({ ...form, whatsapp_number: event.target.value })}
            />
          </label>
          <label>
            Sewa per bulan (Rp)
            <input
              required
              type="number"
              min="1"
              value={form.rent_amount}
              onChange={(event) => setForm({ ...form, rent_amount: Number(event.target.value) })}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Tanggal masuk
            <input
              required
              type="date"
              value={form.entry_date}
              onChange={(event) =>
                setForm({
                  ...form,
                  entry_date: event.target.value,
                  due_date: addMonthsIso(event.target.value, 1),
                })
              }
            />
          </label>
          <label>
            Jatuh tempo pertama
            <input
              required
              type="date"
              min={form.entry_date}
              value={form.due_date}
              onChange={(event) => setForm({ ...form, due_date: event.target.value })}
            />
          </label>
        </div>

        <label>
          Status pembayaran
          <select
            value={form.payment_status}
            onChange={(event) => setForm({ ...form, payment_status: event.target.value })}
          >
            <option value="PAID">Lunas</option>
            <option value="DUE_SOON">Segera jatuh tempo</option>
            <option value="OVERDUE">Menunggak</option>
          </select>
        </label>

        <div className="action-row">
          <button
            type="submit"
            className="button primary"
            disabled={state.loading || loading || !availableRooms.length}
          >
            {state.loading ? 'Menyimpan...' : 'Simpan penyewa'}
          </button>
          <button type="button" className="button secondary" onClick={onCancel}>
            Batal
          </button>
        </div>
      </form>
    </section>
  )
}

function formatDueHint(days) {
  if (typeof days !== 'number') return null
  if (days < 0) return `Lewat ${Math.abs(days)} hari`
  if (days === 0) return 'Hari ini'
  return `${days} hari lagi`
}

export function AdminTenants() {
  const { data, loading, error, reload } = useAdminData('/tenants')
  const [working, setWorking] = useState('')
  const [confirmCheckoutId, setConfirmCheckoutId] = useState('')
  const [feedback, setFeedback] = useState({ error: '', success: '' })
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState('ACTIVE')

  const update = async (tenant, payload) => {
    setWorking(tenant.id)
    setFeedback({ error: '', success: '' })
    try {
      const response = await api.patch(`/tenants/${tenant.id}`, payload)
      setConfirmCheckoutId('')
      await reload()
      setFeedback({ error: '', success: response.data?.message || 'Data penyewa diperbarui.' })
    } catch (requestError) {
      setConfirmCheckoutId('')
      setFeedback({ error: apiMessage(requestError), success: '' })
    } finally {
      setWorking('')
    }
  }

  if (loading) return <AdminPageLoading />

  const visibleTenants = (data || []).filter(
    (tenant) => filter === 'ALL' || tenant.lease_status === filter,
  )

  return (
    <>
      <AdminHeader
        breadcrumb="Operasional / Hunian"
        title="Penyewa"
        action={
          <button type="button" className="button primary" onClick={() => setAdding(!adding)}>
            {adding ? 'Tutup form' : 'Tambah penyewa'} <ArrowRight size={16} aria-hidden="true" />
          </button>
        }
      />

      {(error || feedback.error) && <Alert>{error || feedback.error}</Alert>}
      {feedback.success && <Alert type="success">{feedback.success}</Alert>}

      {adding && (
        <TenantForm
          onCancel={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            setFeedback({ error: '', success: 'Penyewa baru berhasil dicatat.' })
            reload()
          }}
        />
      )}

      <section className="admin-card">
        <div className="table-toolbar">
          <div className="filter-tabs">
            {[
              ['ACTIVE', 'Aktif'],
              ['ENDED', 'Selesai'],
              ['ALL', 'Semua'],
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
          <span>{visibleTenants.length} penyewa</span>
        </div>

        <DataTable
          columns={['Penyewa', 'Kamar', 'Jatuh tempo', 'Pembayaran', 'Status', 'Aksi']}
          rows={visibleTenants.map((tenant) => [
            <>
              <strong>{tenant.tenant_name}</strong>
              <small>{tenant.whatsapp_number}</small>
            </>,
            tenant.room_number,
            <div key={`due-${tenant.id}`}>
              <input
                aria-label={`Jatuh tempo ${tenant.tenant_name}`}
                className="table-date"
                type="date"
                value={String(tenant.due_date).slice(0, 10)}
                disabled={working === tenant.id || tenant.lease_status === 'ENDED'}
                onChange={(event) => update(tenant, { due_date: event.target.value })}
              />
              {tenant.lease_status === 'ACTIVE' && formatDueHint(tenant.days_until_due) && (
                <small>{formatDueHint(tenant.days_until_due)}</small>
              )}
            </div>,
            <select
              key={`pay-${tenant.id}`}
              aria-label={`Status pembayaran ${tenant.tenant_name}`}
              className="table-select"
              value={tenant.payment_status}
              disabled={working === tenant.id || tenant.lease_status === 'ENDED'}
              onChange={(event) => update(tenant, { payment_status: event.target.value })}
            >
              <option value="PAID">Lunas</option>
              <option value="DUE_SOON">Segera jatuh tempo</option>
              <option value="OVERDUE">Menunggak</option>
            </select>,
            <StatusBadge value={tenant.lease_status} key={`status-${tenant.id}`} />,
            tenant.lease_status === 'ACTIVE' ? (
              confirmCheckoutId === tenant.id ? (
                <div className="action-row" key={`confirm-co-${tenant.id}`}>
                  <button
                    type="button"
                    className="small-button reject"
                    disabled={working === tenant.id}
                    onClick={() => update(tenant, { lease_status: 'ENDED' })}
                  >
                    {working === tenant.id ? 'Memproses...' : 'Konfirmasi Keluar'}
                  </button>
                  <button
                    type="button"
                    className="small-button"
                    disabled={working === tenant.id}
                    onClick={() => setConfirmCheckoutId('')}
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  key={`co-${tenant.id}`}
                  type="button"
                  className="small-button reject"
                  onClick={() => setConfirmCheckoutId(tenant.id)}
                >
                  Check-out
                </button>
              )
            ) : (
              'Selesai'
            ),
          ])}
        />
      </section>
    </>
  )
}
