import { useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Copy, MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react'
import { api, apiFieldErrors, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'
import { PageFrame } from '../../components/PageFrame'
import { RoomPhoto } from '../../components/RoomPhoto'
import { useRooms } from '../../hooks/useRooms'
import { formatPrice, todayIso } from '../../utils/format'
import { buildPublicWhatsAppUrl } from '../../utils/whatsapp'

const FIELD_LABELS = {
  applicant_name: 'Nama lengkap',
  whatsapp_number: 'Nomor WhatsApp',
  booking_type: 'Jenis pengajuan',
  planned_date: 'Rencana tanggal',
  duration_months: 'Durasi sewa',
  promo_source: 'Sumber informasi',
  notes: 'Catatan',
}

const WHATSAPP_PATTERN = /^(\+62|62|0)8[1-9][0-9]{7,11}$/

export function Booking() {
  const { roomId } = useParams()
  const { rooms, loading, isFallback, error: roomsError, reload } = useRooms()
  const today = todayIso()
  const errorSummaryRef = useRef(null)

  const targetRoom = useMemo(() => {
    if (!rooms.length) return null
    if (roomId) {
      const requested = rooms.find((item) => item.id === roomId)
      if (requested && requested.status === 'AVAILABLE') return requested
    }
    return rooms.find((item) => item.status === 'AVAILABLE') || null
  }, [rooms, roomId])

  const showcaseRoom = targetRoom || rooms[0] || null

  const [form, setForm] = useState({
    applicant_name: '',
    whatsapp_number: '',
    booking_type: 'BOOKING',
    planned_date: today,
    duration_months: 1,
    promo_source: 'Website',
    notes: '',
  })
  const [state, setState] = useState({ loading: false, error: '', fieldErrors: {}, success: null })
  const [copied, setCopied] = useState(false)

  const update = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (state.fieldErrors[name]) {
      setState((current) => ({
        ...current,
        fieldErrors: { ...current.fieldErrors, [name]: '' },
      }))
    }
  }

  if (loading && !rooms.length) {
    return (
      <PageFrame>
        <section className="empty-state">Memuat formulir pengajuan...</section>
      </PageFrame>
    )
  }

  if (!loading && !targetRoom) {
    return (
      <PageFrame>
        <section className="booking-success">
          <h1>Seluruh unit Standard AC sedang penuh saat ini</h1>
          <p>
            Terima kasih atas minat Anda di Kost Krisna Aji. Saat ini seluruh kamar sedang terisi.
            Silakan hubungi pengelola melalui WhatsApp agar kami dapat mengabarkan segera saat ada
            unit yang kosong atau menjadwalkan kunjungan survei.
          </p>
          <div className="single-room-actions" style={{ justifyContent: 'center' }}>
            <a
              className="button primary"
              href={buildPublicWhatsAppUrl('waitlist')}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={17} aria-hidden="true" /> Hubungi Pengelola via WhatsApp
            </a>
            <Link className="button secondary" to="/rooms">
              Kembali ke informasi kamar
            </Link>
          </div>
        </section>
      </PageFrame>
    )
  }

  if (state.success) {
    const copyCode = async () => {
      try {
        await navigator.clipboard.writeText(state.success.booking_code)
        setCopied(true)
      } catch {
        setCopied(false)
      }
    }

    const confirmWaUrl = buildPublicWhatsAppUrl('booking_confirm', {
      bookingCode: state.success.booking_code,
      applicantName: form.applicant_name,
      plannedDate: form.planned_date,
      bookingType: form.booking_type,
    })

    return (
      <PageFrame>
        <section className="booking-success">
          <span className="success-icon">
            <Check aria-hidden="true" />
          </span>
          <h1>Pengajuan kamar {showcaseRoom?.type || 'Standard AC'} berhasil dikirim</h1>
          <p>
            Data pengajuan Anda sudah disimpan. Pengelola akan menghubungi nomor WhatsApp Anda untuk
            konfirmasi jadwal, atau Anda dapat langsung mengonfirmasi melalui tombol WhatsApp di
            bawah.
          </p>
          <div className="booking-code-box">
            <strong>Kode referensi: {state.success.booking_code}</strong>
            <button type="button" className="small-button" onClick={copyCode}>
              <Copy size={13} aria-hidden="true" /> {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>
          <div className="single-room-actions" style={{ justifyContent: 'center' }}>
            <a
              className="button primary"
              href={confirmWaUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={17} aria-hidden="true" /> Konfirmasi via WhatsApp
            </a>
            <Link className="button secondary" to="/rooms">
              Kembali ke informasi kamar
            </Link>
          </div>
        </section>
      </PageFrame>
    )
  }

  const validateClient = () => {
    const nextErrors = {}
    if (form.applicant_name.trim().length < 3) {
      nextErrors.applicant_name = 'Nama lengkap minimal 3 karakter'
    }
    if (!WHATSAPP_PATTERN.test(form.whatsapp_number.trim())) {
      nextErrors.whatsapp_number = 'Nomor WhatsApp wajib diawali 08, 62, atau +62 (10-15 digit)'
    }
    if (!form.planned_date || form.planned_date < today) {
      nextErrors.planned_date = 'Rencana tanggal tidak boleh sebelum hari ini'
    }
    return nextErrors
  }

  const focusSummary = () => {
    requestAnimationFrame(() => errorSummaryRef.current?.focus())
  }

  const submit = async (event) => {
    event.preventDefault()
    if (loading || isFallback || !targetRoom) {
      setState({
        loading: false,
        error: 'Data kamar langsung dari server belum tersedia. Muat ulang halaman sebelum mengirim pengajuan.',
        fieldErrors: {},
        success: null,
      })
      focusSummary()
      return
    }
    const clientErrors = validateClient()
    if (Object.keys(clientErrors).length) {
      setState({
        loading: false,
        error: 'Periksa kembali isian formulir yang ditandai di bawah',
        fieldErrors: clientErrors,
        success: null,
      })
      focusSummary()
      return
    }

    setState({ loading: true, error: '', fieldErrors: {}, success: null })
    try {
      const response = await api.post('/bookings', {
        ...form,
        room_id: targetRoom.id,
        duration_months: Number(form.duration_months),
      })
      setState({ loading: false, error: '', fieldErrors: {}, success: response.data.data })
    } catch (error) {
      const byField = {}
      for (const item of apiFieldErrors(error)) {
        if (item.field && !byField[item.field]) byField[item.field] = item.message
      }
      setState({
        loading: false,
        error: apiMessage(error, 'Pengajuan belum dapat disimpan. Pastikan backend dan database aktif.'),
        fieldErrors: byField,
        success: null,
      })
      focusSummary()
    }
  }

  const activeFieldErrors = Object.entries(state.fieldErrors).filter(([, msg]) => Boolean(msg))
  const photoSrc =
    showcaseRoom?.image && !showcaseRoom.image.includes('images.unsplash.com')
      ? showcaseRoom.image
      : '/assets/plates/room-thumb-1.png'

  return (
    <PageFrame>
      <section className="booking-layout">
        <div className="booking-aside">
          <Link className="back-link" to="/rooms">
            <ArrowLeft size={16} aria-hidden="true" /> Kembali ke informasi kamar
          </Link>
          <h1>Pengajuan {showcaseRoom?.type || 'Standard AC'}</h1>
          <p>
            Isi data singkat berikut untuk menjadwalkan survei atau mengajukan booking. Pengajuan
            ini belum merupakan pembayaran atau kontrak sewa.
          </p>
          <div className="booking-room">
            <div className="booking-room-thumb">
              <RoomPhoto
                src={photoSrc}
                alt={`Kamar ${showcaseRoom?.type || 'Standard AC'}`}
                roomNumber={showcaseRoom?.type || 'Standard AC'}
              />
            </div>
            <span>
              <strong>{showcaseRoom?.type || 'Standard AC'}</strong>
              <small>Rp {formatPrice(showcaseRoom?.price || 1500000)} / bulan</small>
              {showcaseRoom?.priceQuarterly && (
                <small>Paket 3 bulan: Rp {formatPrice(showcaseRoom.priceQuarterly)}</small>
              )}
            </span>
          </div>
        </div>

        <form className="booking-form" onSubmit={submit} noValidate>
          {isFallback && (
            <div className="preview-alert-row">
              <Alert type="info">
                {roomsError ||
                  'Koneksi ke server belum aktif. Pengajuan sementara dinonaktifkan sampai data kamar berhasil dimuat.'}
              </Alert>
              <button type="button" className="button secondary" onClick={reload}>
                <RefreshCw size={15} aria-hidden="true" /> Muat ulang
              </button>
            </div>
          )}

          {activeFieldErrors.length > 0 ? (
            <div className="error-summary" role="alert" tabIndex={-1} ref={errorSummaryRef}>
              <strong>Ada isian yang perlu diperbaiki:</strong>
              <ul>
                {activeFieldErrors.map(([field, msg]) => (
                  <li key={field}>
                    <a href={`#${field}`}>
                      {FIELD_LABELS[field] || field}: {msg}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            state.error && (
              <div ref={errorSummaryRef} tabIndex={-1}>
                <Alert>{state.error}</Alert>
              </div>
            )
          )}

          <label htmlFor="applicant_name">
            Nama lengkap
            <input
              id="applicant_name"
              name="applicant_name"
              value={form.applicant_name}
              onChange={update}
              required
              minLength="3"
              aria-invalid={Boolean(state.fieldErrors.applicant_name)}
              aria-describedby={state.fieldErrors.applicant_name ? 'err-applicant_name' : undefined}
              placeholder="Contoh: Budi Santoso"
            />
            {state.fieldErrors.applicant_name && (
              <span id="err-applicant_name" className="field-error">
                {state.fieldErrors.applicant_name}
              </span>
            )}
          </label>

          <label htmlFor="whatsapp_number">
            Nomor WhatsApp
            <input
              id="whatsapp_number"
              name="whatsapp_number"
              value={form.whatsapp_number}
              onChange={update}
              required
              aria-invalid={Boolean(state.fieldErrors.whatsapp_number)}
              aria-describedby={state.fieldErrors.whatsapp_number ? 'err-whatsapp_number' : undefined}
              placeholder="081234567890"
            />
            {state.fieldErrors.whatsapp_number && (
              <span id="err-whatsapp_number" className="field-error">
                {state.fieldErrors.whatsapp_number}
              </span>
            )}
          </label>

          <label htmlFor="booking_type">
            Jenis pengajuan
            <select
              id="booking_type"
              name="booking_type"
              value={form.booking_type}
              onChange={update}
            >
              <option value="BOOKING">Booking kamar</option>
              <option value="SURVEY">Survei lokasi</option>
            </select>
          </label>

          <div className="form-row">
            <label htmlFor="planned_date">
              Rencana tanggal
              <input
                id="planned_date"
                name="planned_date"
                value={form.planned_date}
                onChange={update}
                required
                min={today}
                type="date"
                aria-invalid={Boolean(state.fieldErrors.planned_date)}
                aria-describedby={state.fieldErrors.planned_date ? 'err-planned_date' : undefined}
              />
              {state.fieldErrors.planned_date && (
                <span id="err-planned_date" className="field-error">
                  {state.fieldErrors.planned_date}
                </span>
              )}
            </label>
            <label htmlFor="duration_months">
              Durasi sewa
              <select
                id="duration_months"
                name="duration_months"
                value={form.duration_months}
                onChange={update}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {index + 1} bulan
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label htmlFor="promo_source">
            Sumber informasi
            <select
              id="promo_source"
              name="promo_source"
              value={form.promo_source}
              onChange={update}
            >
              <option>Website</option>
              <option>Google Maps</option>
              <option>Media Sosial</option>
              <option>Instagram</option>
              <option>Facebook</option>
              <option>TikTok</option>
              <option>Mamikos</option>
              <option>Teman</option>
              <option>Lewat Depan Kos</option>
              <option>Lainnya</option>
            </select>
          </label>

          <label htmlFor="notes">
            Catatan <span className="optional">Opsional</span>
            <textarea
              id="notes"
              name="notes"
              value={form.notes}
              onChange={update}
              rows="4"
              maxLength="500"
              placeholder="Tulis pertanyaan atau kebutuhan khusus"
            />
          </label>

          <button className="button primary" disabled={state.loading || isFallback} type="submit">
            {state.loading ? 'Memproses pengajuan...' : 'Kirim pengajuan'}{' '}
            {!state.loading && <ArrowRight size={17} aria-hidden="true" />}
          </button>

          <small className="form-note">
            <ShieldCheck size={15} aria-hidden="true" /> Data hanya digunakan untuk menindaklanjuti
            pengajuanmu.
          </small>
        </form>
      </section>
    </PageFrame>
  )
}
