import { formatPrice } from './format.js'

export const KOST_WHATSAPP_NUMBER = '6282199269238'
export const KOST_WHATSAPP_DISPLAY = '+62 821-9926-9238'

export function normalizeWhatsAppNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`
  return digits
}

export function buildWhatsAppUrl(rawPhone, message = '') {
  const phone = normalizeWhatsAppNumber(rawPhone)
  if (!phone) return ''
  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${phone}${query}`
}

export function formatIndonesianDate(isoDate) {
  if (!isoDate) return '-'
  const clean = String(isoDate).slice(0, 10)
  const parsed = new Date(`${clean}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return clean
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed)
}

export function buildPublicWhatsAppUrl(intent = 'inquiry', context = {}) {
  const { bookingCode, applicantName, plannedDate, bookingType } = context
  let message =
    'Halo pengelola Kost Krisna Aji, saya tertarik dengan kamar Standard AC. Boleh minta informasi ketersediaan dan jadwal survei?'

  if (intent === 'survey') {
    message =
      'Halo pengelola Kost Krisna Aji, saya ingin menjadwalkan survei kamar Standard AC. Kapan jadwal yang tersedia?'
  } else if (intent === 'waitlist') {
    message =
      'Halo pengelola Kost Krisna Aji, saya melihat saat ini kamar sedang penuh. Boleh diinfokan jika nanti ada unit Standard AC yang kosong?'
  } else if (intent === 'booking_confirm' && bookingCode) {
    const jenis = bookingType === 'SURVEY' ? 'survei lokasi' : 'booking kamar'
    const tanggal = plannedDate ? ` untuk tanggal ${formatIndonesianDate(plannedDate)}` : ''
    const nama = applicantName ? ` atas nama ${applicantName}` : ''
    message = `Halo pengelola Kost Krisna Aji, saya baru saja mengirim pengajuan ${jenis}${nama}${tanggal} dengan kode referensi ${bookingCode}. Mohon konfirmasinya, terima kasih.`
  }

  return buildWhatsAppUrl(KOST_WHATSAPP_NUMBER, message)
}

export function getTenantWhatsAppTemplates(tenant) {
  const name = tenant?.tenant_name || 'Bapak/Ibu'
  const room = tenant?.room_number ? `Kamar ${tenant.room_number}` : 'kamar Anda'
  const dueDate = formatIndonesianDate(tenant?.due_date)
  const amount = `Rp ${formatPrice(tenant?.rent_amount)}`

  return [
    {
      id: 'reminder',
      label: 'Pengingat Jatuh Tempo',
      description: 'Ramah, mengingatkan tanggal & nominal sewa',
      message: [
        `Halo ${name},`,
        '',
        `Kami dari pengelola Kost Krisna Aji ingin mengingatkan bahwa tagihan sewa untuk ${room} sebesar ${amount} akan jatuh tempo pada ${dueDate}.`,
        '',
        'Mohon kesediaannya untuk melakukan pembayaran tepat waktu. Jika sudah melakukan transfer, silakan kirimkan bukti pembayarannya di sini ya. Terima kasih banyak.',
      ].join('\n'),
    },
    {
      id: 'overdue',
      label: 'Tagihan Terlambat (Overdue)',
      description: 'Sopan namun tegas untuk tagihan lewat jatuh tempo',
      message: [
        `Halo ${name},`,
        '',
        `Kami dari pengelola Kost Krisna Aji ingin menginformasikan bahwa tagihan sewa ${room} sebesar ${amount} dengan jatuh tempo ${dueDate} belum kami terima.`,
        '',
        'Mohon segera menyelesaikan pembayaran atau mengabari kami apabila ada kendala agar dapat kami bantu koordinasikan. Terima kasih atas perhatiannya.',
      ].join('\n'),
    },
    {
      id: 'paid',
      label: 'Konfirmasi Pembayaran Lunas',
      description: 'Ucapan terima kasih & konfirmasi lunas',
      message: [
        `Halo ${name},`,
        '',
        `Terima kasih, pembayaran sewa ${room} sebesar ${amount} untuk periode jatuh tempo ${dueDate} telah kami terima dan berstatus LUNAS.`,
        '',
        'Semoga selalu nyaman tinggal di Kost Krisna Aji. Jika ada kendala fasilitas kamar, silakan hubungi kami kapan saja.',
      ].join('\n'),
    },
  ]
}

export function getBookingWhatsAppTemplates(booking) {
  const name = booking?.applicant_name || 'Bapak/Ibu'
  const room = booking?.room_number ? `Kamar ${booking.room_number}` : 'kamar Standard AC'
  const code = booking?.booking_code || '-'
  const plannedDate = formatIndonesianDate(booking?.planned_date)

  return [
    {
      id: 'survey_confirm',
      label: 'Konfirmasi Jadwal Survei',
      description: 'Konfirmasi kunjungan survei lokasi',
      message: [
        `Halo ${name},`,
        '',
        `Terima kasih telah mengajukan jadwal survei di Kost Krisna Aji (kode: ${code}) pada tanggal ${plannedDate}.`,
        '',
        'Jadwal survei Anda telah kami catat. Lokasi kami di Jl. Kaliurang, Dayu, Sleman (jam survei 09.00–17.00 WIB). Mohon kabari jam kedatangannya agar kami bisa menyambut Anda. Terima kasih.',
      ].join('\n'),
    },
    {
      id: 'booking_approve',
      label: 'Persetujuan Booking Kamar',
      description: 'Konfirmasi pengajuan sewa disetujui',
      message: [
        `Halo ${name},`,
        '',
        `Kabar baik! Pengajuan booking Anda di Kost Krisna Aji (kode: ${code}) untuk ${room} dengan rencana masuk ${plannedDate} telah kami SETUJUI.`,
        '',
        'Silakan konfirmasi kembali jadwal check-in dan pembayaran awal melalui chat ini agar kamar segera kami siapkan. Terima kasih.',
      ].join('\n'),
    },
    {
      id: 'booking_reject',
      label: 'Info Penolakan / Kamar Penuh',
      description: 'Pemberitahuan sopan jika unit belum tersedia',
      message: [
        `Halo ${name},`,
        '',
        `Terima kasih telah menghubungi Kost Krisna Aji terkait pengajuan dengan kode ${code}. Mohon maaf, untuk jadwal ${plannedDate} saat ini unit kamar sedang penuh sehingga pengajuan belum dapat kami setujui.`,
        '',
        'Apabila berkenan, kami dapat menghubungi Anda kembali segera setelah ada unit yang tersedia. Terima kasih atas pengertiannya.',
      ].join('\n'),
    },
  ]
}
