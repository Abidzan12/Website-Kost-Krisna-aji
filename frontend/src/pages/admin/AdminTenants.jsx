import { useMemo, useState } from 'react'
import { ArrowRight, ArrowUpDown, MessageCircle, Search, X } from 'lucide-react'
import { api, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'
import {
  AdminHeader,
  AdminPageLoading,
  DataTable,
  EmptyState,
  StatusBadge,
} from '../../components/AdminUI'
import { WhatsAppTemplateModal } from '../../components/WhatsAppTemplateModal'
import { useAdminData } from '../../hooks/useAdminData'
import { addMonthsIso, todayIso } from '../../utils/format'
import { getTenantWhatsAppTemplates } from '../../utils/whatsapp'

const SORT_OPTIONS = [
  { value: 'due_asc', label: 'Jatuh Tempo Terdekat' },
  { value: 'due_desc', label: 'Jatuh Tempo Terjauh' },
  { value: 'room_asc', label: 'Nomor Kamar (1 → 10)' },
  { value: 'name_asc', label: 'Nama Penyewa (A–Z)' },
  { value: 'name_desc', label: 'Nama Penyewa (Z–A)' },
  { value: 'entry_desc', label: 'Tanggal Masuk Terbaru' },
]

function compareRoomNumber(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'id', { numeric: true, sensitivity: 'base' })
}

function TenantForm({ onSaved, onCancel }) {
  const { data, loading, error } = useAdminData('/rooms')
  const availableRooms = (data?.rooms || [])
    .filter((room) => room.status === 'AVAILABLE')
    .sort((a, b) => compareRoomNumber(a.room_number, b.room_number))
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
                  Kamar {room.room_number} · {room.room_type}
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

function defaultTemplateForTenant(tenant) {
  if (tenant?.payment_status === 'OVERDUE') return 'overdue'
  if (tenant?.payment_status === 'PAID') return 'paid'
  return 'reminder'
}

export function AdminTenants() {
  const { data, loading, error, reload } = useAdminData('/tenants')
  const [working, setWorking] = useState('')
  const [confirmCheckoutId, setConfirmCheckoutId] = useState('')
  const [feedback, setFeedback] = useState({ error: '', success: '' })
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState('ACTIVE')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('due_asc')
  const [waTenant, setWaTenant] = useState(null)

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

  const visibleTenants = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = (data || []).filter((tenant) => {
      if (filter !== 'ALL' && tenant.lease_status !== filter) return false
      if (!query) return true
      const haystack = [
        tenant.tenant_name,
        tenant.room_number,
        `kamar ${tenant.room_number}`,
        tenant.whatsapp_number,
        tenant.booking_code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    })

    return filtered.slice().sort((a, b) => {
      if (sortBy === 'due_asc') {
        return String(a.due_date || '').localeCompare(String(b.due_date || ''))
      }
      if (sortBy === 'due_desc') {
        return String(b.due_date || '').localeCompare(String(a.due_date || ''))
      }
      if (sortBy === 'room_asc') {
        return compareRoomNumber(a.room_number, b.room_number)
      }
      if (sortBy === 'name_asc') {
        return String(a.tenant_name || '').localeCompare(String(b.tenant_name || ''), 'id')
      }
      if (sortBy === 'name_desc') {
        return String(b.tenant_name || '').localeCompare(String(a.tenant_name || ''), 'id')
      }
      if (sortBy === 'entry_desc') {
        return String(b.entry_date || '').localeCompare(String(a.entry_date || ''))
      }
      return 0
    })
  }, [data, filter, search, sortBy])

  if (loading) return <AdminPageLoading />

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
        <div className="table-toolbar tenant-toolbar">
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

          <div className="tenant-controls">
            <label className="admin-search-field">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama, kamar, WA, atau kode..."
                aria-label="Cari penyewa"
              />
              {search && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearch('')}
                  aria-label="Hapus pencarian"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </label>

            <label className="admin-sort-field">
              <ArrowUpDown size={14} aria-hidden="true" />
              <select
                aria-label="Urutkan penyewa"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <span className="tabular">{visibleTenants.length} penyewa</span>
          </div>
        </div>

        {visibleTenants.length === 0 ? (
          <EmptyState
            title="Penyewa tidak ditemukan"
            detail={
              search
                ? `Tidak ada data yang cocok dengan kata kunci "${search}".`
                : 'Belum ada data penyewa pada kategori status ini.'
            }
          />
        ) : (
          <DataTable
            columns={['Penyewa', 'Kamar', 'Jatuh tempo', 'Pembayaran', 'Status', 'Aksi']}
            rows={visibleTenants.map((tenant) => [
              <>
                <strong>{tenant.tenant_name}</strong>
                <small>
                  {tenant.whatsapp_number}
                  {tenant.booking_code ? ` · ${tenant.booking_code}` : ''}
                </small>
              </>,
              `Kamar ${tenant.room_number}`,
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
              <div className="action-row" key={`actions-${tenant.id}`}>
                <button
                  type="button"
                  className="small-button wa-trigger"
                  onClick={() => setWaTenant(tenant)}
                >
                  <MessageCircle size={13} aria-hidden="true" /> Template WA
                </button>
                {tenant.lease_status === 'ACTIVE' ? (
                  confirmCheckoutId === tenant.id ? (
                    <>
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
                    </>
                  ) : (
                    <button
                      type="button"
                      className="small-button reject"
                      onClick={() => setConfirmCheckoutId(tenant.id)}
                    >
                      Check-out
                    </button>
                  )
                ) : null}
              </div>,
            ])}
          />
        )}
      </section>

      {waTenant && (
        <WhatsAppTemplateModal
          key={waTenant.id}
          open={Boolean(waTenant)}
          onClose={() => setWaTenant(null)}
          recipientName={`${waTenant.tenant_name} (Kamar ${waTenant.room_number})`}
          recipientPhone={waTenant.whatsapp_number}
          templates={getTenantWhatsAppTemplates(waTenant)}
          defaultTemplateId={defaultTemplateForTenant(waTenant)}
        />
      )}
    </>
  )
}
