import { useRef, useState } from 'react'
import { ArrowRight, Film, ImagePlus, Trash2 } from 'lucide-react'
import { api, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'
import { AdminHeader, AdminPageLoading, DataTable, StatusBadge } from '../../components/AdminUI'
import { useAdminData } from '../../hooks/useAdminData'
import { formatPrice, resolveMediaUrl } from '../../utils/format'

const MAX_MEDIA_ITEMS = 12
const ACCEPTED_MEDIA =
  'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime'

function initialMediaList(initial) {
  if (Array.isArray(initial?.media) && initial.media.length) {
    return initial.media
      .filter((item) => item && typeof item.url === 'string' && item.url)
      .map((item) => ({ url: item.url, type: item.type === 'video' ? 'video' : 'image' }))
  }
  if (initial?.image_url) return [{ url: initial.image_url, type: 'image' }]
  return []
}

function RoomForm({ initial, onSaved, onCancel }) {
  const fileInputRef = useRef(null)
  const [form, setForm] = useState(
    initial
      ? {
          room_number: initial.room_number,
          room_type: initial.room_type,
          price_monthly: initial.price_monthly,
          price_quarterly: initial.price_quarterly ?? '',
          status: initial.status,
          size_sqm: initial.size_sqm,
          facilities: Array.isArray(initial.facilities) ? initial.facilities : [],
          description: initial.description || '',
          media: initialMediaList(initial),
        }
      : {
          room_number: '',
          room_type: 'Standard AC',
          price_monthly: 1500000,
          price_quarterly: 4200000,
          status: 'AVAILABLE',
          size_sqm: '3 × 4 m',
          facilities: ['AC 1 PK', 'Wi-Fi 50 Mbps'],
          description: '',
          media: [],
        },
  )
  const [state, setState] = useState({ loading: false, uploading: false, error: '' })

  const handleUploadFiles = async (event) => {
    const selected = Array.from(event.target.files || [])
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (!selected.length) return

    const remaining = MAX_MEDIA_ITEMS - form.media.length
    if (remaining <= 0) {
      setState((current) => ({
        ...current,
        error: `Maksimal ${MAX_MEDIA_ITEMS} foto/video per kamar`,
      }))
      return
    }

    const batch = selected.slice(0, remaining)
    setState((current) => ({ ...current, uploading: true, error: '' }))
    const uploaded = []
    try {
      for (const file of batch) {
        const response = await api.post('/uploads', file, {
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          timeout: 60000,
        })
        const item = response.data?.data
        if (item?.url) {
          uploaded.push({ url: item.url, type: item.type === 'video' ? 'video' : 'image' })
        }
      }
      if (uploaded.length) {
        setForm((current) => ({ ...current, media: [...current.media, ...uploaded] }))
      }
      setState((current) => ({
        ...current,
        uploading: false,
        error:
          selected.length > remaining
            ? `Hanya ${remaining} file pertama yang diunggah (batas maksimal ${MAX_MEDIA_ITEMS} media per kamar)`
            : '',
      }))
    } catch (error) {
      if (uploaded.length) {
        setForm((current) => ({ ...current, media: [...current.media, ...uploaded] }))
      }
      setState((current) => ({ ...current, uploading: false, error: apiMessage(error) }))
    }
  }

  const removeMedia = (index) => {
    setForm((current) => ({
      ...current,
      media: current.media.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (state.uploading) return
    setState((current) => ({ ...current, loading: true, error: '' }))
    const coverImage = form.media.find((item) => item.type === 'image')?.url || ''
    const payload = {
      ...form,
      price_quarterly: form.price_quarterly === '' ? null : Number(form.price_quarterly),
      image_url: coverImage,
    }
    try {
      const response = initial
        ? await api.put(`/rooms/${initial.id}`, payload)
        : await api.post('/rooms', payload)
      onSaved(response.data.data)
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: apiMessage(error) }))
    }
  }

  const firstImageIndex = form.media.findIndex((item) => item.type === 'image')

  return (
    <form className="inline-form" onSubmit={submit}>
      {state.error && <Alert>{state.error}</Alert>}

      <div className="form-row">
        <label>
          Nomor kamar
          <input
            value={form.room_number}
            onChange={(event) => setForm({ ...form, room_number: event.target.value })}
            required
          />
        </label>
        <label>
          Tipe kamar
          <input
            value={form.room_type}
            onChange={(event) => setForm({ ...form, room_type: event.target.value })}
            required
          />
        </label>
      </div>

      <div className="form-row">
        <label>
          Harga per bulan
          <input
            type="number"
            min="1"
            value={form.price_monthly}
            onChange={(event) => setForm({ ...form, price_monthly: Number(event.target.value) })}
            required
          />
        </label>
        <label>
          Harga paket 3 bulan (opsional)
          <input
            type="number"
            min="1"
            value={form.price_quarterly}
            onChange={(event) =>
              setForm({
                ...form,
                price_quarterly: event.target.value === '' ? '' : Number(event.target.value),
              })
            }
            placeholder="4200000"
          />
        </label>
      </div>

      <div className="form-row">
        <label>
          Ukuran
          <input
            value={form.size_sqm}
            onChange={(event) => setForm({ ...form, size_sqm: event.target.value })}
            required
          />
        </label>
        <label>
          Status
          <select
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value })}
          >
            <option value="AVAILABLE">Tersedia</option>
            <option value="OCCUPIED">Terisi</option>
          </select>
        </label>
      </div>

      <label>
        Fasilitas
        <input
          value={form.facilities.join(', ')}
          onChange={(event) =>
            setForm({
              ...form,
              facilities: event.target.value
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean),
            })
          }
        />
      </label>

      <div className="media-upload-field">
        <span className="media-field-label">
          Foto &amp; Video Kamar <span className="optional">Opsional · maks. {MAX_MEDIA_ITEMS} file</span>
        </span>
        <div className="media-upload-box">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_MEDIA}
            multiple
            className="media-file-input"
            id="room-media-upload"
            disabled={state.uploading || form.media.length >= MAX_MEDIA_ITEMS}
            onChange={handleUploadFiles}
          />
          <label
            htmlFor="room-media-upload"
            className={
              state.uploading || form.media.length >= MAX_MEDIA_ITEMS
                ? 'media-upload-trigger disabled'
                : 'media-upload-trigger'
            }
          >
            <ImagePlus size={18} aria-hidden="true" />
            <span>
              {state.uploading
                ? 'Mengunggah media...'
                : 'Pilih beberapa foto atau video dari perangkat'}
            </span>
            <small>JPG, PNG, WebP, GIF (maks. 10 MB) · MP4, WebM, MOV (maks. 30 MB)</small>
          </label>

          {form.media.length > 0 && (
            <div className="media-preview-grid">
              {form.media.map((item, index) => (
                <div key={`${item.url}-${index}`} className="media-preview-item">
                  {item.type === 'video' ? (
                    <video
                      src={resolveMediaUrl(item.url)}
                      muted
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <img src={resolveMediaUrl(item.url)} alt={`Preview media kamar ${index + 1}`} />
                  )}
                  <span className="media-tag">
                    {item.type === 'video' ? (
                      <>
                        <Film size={11} aria-hidden="true" /> Video
                      </>
                    ) : index === firstImageIndex ? (
                      'Foto utama'
                    ) : (
                      `Foto ${index + 1}`
                    )}
                  </span>
                  <button
                    type="button"
                    className="media-remove"
                    aria-label={`Hapus media ${index + 1}`}
                    onClick={() => removeMedia(index)}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <label>
        Deskripsi
        <textarea
          value={form.description || ''}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
          rows="3"
        />
      </label>

      <div className="action-row">
        <button
          type="submit"
          className="button primary"
          disabled={state.loading || state.uploading}
        >
          {state.loading
            ? 'Menyimpan perubahan...'
            : initial
              ? 'Simpan perubahan'
              : 'Tambah kamar'}
        </button>
        {onCancel && (
          <button type="button" className="button secondary" onClick={onCancel}>
            Batal
          </button>
        )}
      </div>
    </form>
  )
}

export function AdminRooms() {
  const { data, loading, error, reload } = useAdminData('/rooms')
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [deleting, setDeleting] = useState('')
  const [feedback, setFeedback] = useState({ error: '', success: '' })

  if (loading) return <AdminPageLoading />

  const rooms = data?.rooms || []

  const removeRoom = async (room) => {
    setDeleting(room.id)
    setFeedback({ error: '', success: '' })
    try {
      await api.delete(`/rooms/${room.id}`)
      if (editing?.id === room.id) setEditing(null)
      setConfirmDeleteId('')
      await reload()
      setFeedback({ error: '', success: `Kamar ${room.room_number} berhasil dihapus.` })
    } catch (requestError) {
      setConfirmDeleteId('')
      setFeedback({ error: apiMessage(requestError), success: '' })
    } finally {
      setDeleting('')
    }
  }

  return (
    <>
      <AdminHeader
        breadcrumb="Inventaris"
        title="Data kamar"
        action={
          <button
            type="button"
            className="button primary"
            onClick={() => {
              setAdding(true)
              setEditing(null)
              setConfirmDeleteId('')
              setFeedback({ error: '', success: '' })
            }}
          >
            Tambah kamar <ArrowRight size={16} aria-hidden="true" />
          </button>
        }
      />

      {(error || feedback.error) && <Alert>{error || feedback.error}</Alert>}
      {feedback.success && <Alert type="success">{feedback.success}</Alert>}

      {(adding || editing) && (
        <section className="admin-card form-card">
          <h2>{editing ? `Edit kamar ${editing.room_number}` : 'Tambah kamar baru'}</h2>
          <RoomForm
            key={editing?.id || 'new'}
            initial={editing}
            onCancel={() => {
              setAdding(false)
              setEditing(null)
            }}
            onSaved={() => {
              const wasEditing = Boolean(editing)
              setAdding(false)
              setEditing(null)
              setFeedback({
                error: '',
                success: wasEditing ? 'Perubahan kamar tersimpan.' : 'Kamar baru ditambahkan.',
              })
              reload()
            }}
          />
        </section>
      )}

      <section className="admin-card">
        <DataTable
          columns={['Kamar', 'Tipe', 'Harga', 'Status', 'Aksi']}
          rows={rooms.map((room) => [
            room.room_number,
            room.room_type,
            `Rp ${formatPrice(room.price_monthly)}`,
            <StatusBadge value={room.status} key={`status-${room.id}`} />,
            confirmDeleteId === room.id ? (
              <div className="action-row" key={`confirm-${room.id}`}>
                <button
                  type="button"
                  className="small-button reject"
                  disabled={deleting === room.id}
                  onClick={() => removeRoom(room)}
                >
                  {deleting === room.id ? 'Menghapus...' : 'Konfirmasi Hapus'}
                </button>
                <button
                  type="button"
                  className="small-button"
                  disabled={deleting === room.id}
                  onClick={() => setConfirmDeleteId('')}
                >
                  Batal
                </button>
              </div>
            ) : (
              <div className="action-row" key={`actions-${room.id}`}>
                <button
                  type="button"
                  className="small-button"
                  onClick={() => {
                    setEditing(room)
                    setAdding(false)
                    setConfirmDeleteId('')
                    setFeedback({ error: '', success: '' })
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="small-button reject"
                  onClick={() => setConfirmDeleteId(room.id)}
                >
                  Hapus
                </button>
              </div>
            ),
          ])}
        />
      </section>
    </>
  )
}
