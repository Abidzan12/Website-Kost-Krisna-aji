export const KOST_HERO_IMAGE = '/assets/kost/fasad-depan.jpg'

export const KOST_GALLERY = [
  {
    url: '/assets/kost/kamar-ac-meja.jpg',
    type: 'image',
    label: 'AC & Meja Belajar',
    alt: 'Interior kamar Kost Krisna Aji dengan AC, meja belajar, dan jendela menghadap halaman hijau',
    position: 'center 45%',
  },
  {
    url: '/assets/kost/kamar-kasur.jpg',
    type: 'image',
    label: 'Kasur Spring Bed',
    alt: 'Kasur spring bed lengkap bantal dan guling di kamar Kost Krisna Aji',
    position: 'center 55%',
  },
  {
    url: '/assets/kost/kamar-lemari-tv.jpg',
    type: 'image',
    label: 'Lemari & TV',
    alt: 'Lemari pakaian bercermin dan TV dinding di dalam kamar Kost Krisna Aji',
    position: 'center 28%',
  },
  {
    url: '/assets/kost/kamar-mandi.jpg',
    type: 'image',
    label: 'Kamar Mandi Dalam',
    alt: 'Kamar mandi dalam bersih dengan shower dan kloset duduk di Kost Krisna Aji',
    position: 'center 42%',
  },
  {
    url: '/assets/kost/koridor-balkon.jpg',
    type: 'image',
    label: 'Balkon & Koridor',
    alt: 'Koridor lantai dua Kost Krisna Aji dengan kursi santai menghadap area hijau',
    position: 'center 62%',
  },
  {
    url: '/assets/kost/fasad-depan.jpg',
    type: 'image',
    label: 'Fasad & Parkir',
    alt: 'Tampak depan bangunan Kost Krisna Aji lengkap dengan area parkir mobil dan motor',
    position: 'center 48%',
  },
]

export const KOST_INFO = {
  name: 'Kost Krisna Aji',
  segment: 'Kost Khusus Putra',
  roomType: 'Standard AC',
  roomSize: '3 × 4 m',
  totalUnits: 10,
  monthlyPrice: 1500000,
  quarterlyPrice: 4200000,
  quarterlyMonthlyRate: 1400000,
  quarterlySavings: 300000,
  minDp: 500000,
  securityDeposit: 0,
  maxOccupancy: 2,
  surveyHours: '09.00 – 17.00 WIB',
  surveyDays: 'Senin – Minggu',
  guestCurfew: '22.00 WIB',
  paymentMethod: 'Transfer bank',
  dpPolicy:
    'Jika dibatalkan oleh pihak kos karena kamar penuh, DP dikembalikan. Jika dibatalkan oleh penyewa, DP hangus.',
  addressShort: 'Jl. Kaliurang, Dayu, Sleman',
  addressFull:
    'Jl. Kaliurang, Dayu, Sinduharjo, Kec. Ngaglik, Kabupaten Sleman, DI Yogyakarta 56483',
}

export const KOST_ROOM_FACILITIES = [
  'AC 1 PK',
  'Kasur double bed',
  'TV Android',
  'Meja & kursi belajar',
  'Lemari pakaian',
  'Kamar mandi dalam',
  'Wi-Fi 50 Mbps',
]

export const KOST_SHARED_FACILITIES = [
  'Parkiran luas untuk motor & mobil',
  'Dapur & alat masak bersama',
  'CCTV 24 jam',
  'Akses penghuni 24 jam',
]

export const KOST_INCLUSIONS = [
  'Wi-Fi 50 Mbps',
  'Air bersih',
  'Pengelolaan sampah',
  'Parkir motor & mobil',
  'CCTV 24 jam',
  'Perabot kamar lengkap',
  'Tanpa uang jaminan (Rp 0)',
]

export const KOST_EXCLUSIONS = [
  'Listrik memakai token terpisah, dibayar sesuai pemakaian masing-masing penghuni',
  'Tidak tersedia water heater',
  'Maksimal 2 orang per kamar',
  'Jam malam tamu pukul 22.00 WIB; tamu menginap wajib melapor kepada pengelola',
]

export const KOST_BOOKING_STEPS = [
  {
    step: '01',
    title: 'Ajukan Survei atau Booking',
    description:
      'Pilih Booking kamar atau Survei lokasi melalui formulir online di website atau hubungi pengelola lewat WhatsApp.',
  },
  {
    step: '02',
    title: 'Konfirmasi Jadwal & Survei Langsung',
    description:
      'Pengelola akan mengonfirmasi jadwal kunjungan melalui WhatsApp. Survei lokasi tersedia setiap hari pukul 09.00 – 17.00 WIB.',
  },
  {
    step: '03',
    title: 'Transfer DP Minimal Rp 500.000',
    description:
      'Pembayaran dilakukan via transfer bank tanpa uang jaminan. Jika dibatalkan pihak kos karena kamar penuh, DP dikembalikan; jika dibatalkan penyewa, DP hangus.',
  },
]

export const KOST_FAQ_ITEMS = [
  {
    id: 'penghuni-putra',
    question: 'Apakah Kost Krisna Aji khusus putra dan maksimal berapa orang per kamar?',
    answer:
      'Ya, Kost Krisna Aji adalah kost khusus putra dengan kapasitas maksimal 2 orang per kamar.',
  },
  {
    id: 'tarif-paket',
    question: 'Apa perbedaan tarif sewa 1 bulan dan paket 3 bulan?',
    answer:
      'Tarif sewa 1 bulan adalah Rp 1.500.000 / bulan. Untuk paket sewa 3 bulan dibayar sekaligus sebesar Rp 4.200.000 (Rp 1.400.000 / bulan), sehingga Anda hemat Rp 300.000 dibanding sewa bulanan.',
  },
  {
    id: 'utilitas-listrik',
    question: 'Apa saja yang sudah termasuk sewa dan bagaimana dengan listrik serta water heater?',
    answer:
      'Wi-Fi 50 Mbps, air, dan pengelolaan sampah sudah termasuk dalam harga sewa. Listrik memakai token terpisah sesuai pemakaian masing-masing penghuni, dan kamar tidak dilengkapi water heater.',
  },
  {
    id: 'akses-tamu',
    question: 'Bagaimana aturan jam malam, akses 24 jam, dan keamanan CCTV?',
    answer:
      'Area kos dilengkapi CCTV 24 jam dan penghuni memiliki akses 24 jam. Jam malam pukul 22.00 WIB hanya berlaku untuk tamu berkunjung; tamu boleh menginap apabila sudah melapor kepada pengelola.',
  },
  {
    id: 'dp-pembayaran',
    question: 'Bagaimana ketentuan DP, uang jaminan, dan metode pembayarannya?',
    answer:
      'Tidak ada uang jaminan (Rp 0). Pembayaran dilakukan melalui transfer bank dengan DP booking minimal Rp 500.000 (boleh lebih sesuai keinginan). Jika dibatalkan pihak kos karena kamar penuh, DP dikembalikan; jika dibatalkan penyewa, DP hangus.',
  },
]

export function formatAvailabilityLabel(summary, loading = false) {
  const total = Number(summary?.total || 0)
  const available = Number(summary?.available || 0)
  if (loading && total === 0) {
    return 'Memuat ketersediaan kamar...'
  }
  if (!loading && total === 0) {
    return 'Hubungi pengelola untuk cek ketersediaan'
  }
  if (available > 0) {
    return `${available} dari ${total} kamar tersedia`
  }
  return `Seluruh ${total} kamar sedang terisi`
}

export const rooms = [
  {
    id: 'unit-1',
    number: '1',
    type: 'Standard AC',
    price: 1500000,
    priceQuarterly: 4200000,
    size: '3 × 4 m',
    status: 'AVAILABLE',
    image: '/assets/kost/kamar-ac-meja.jpg',
    features: ['AC 1 PK', 'Wi-Fi 50 Mbps', 'TV Android', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'],
    description:
      'Kamar Standard AC siap huni dengan pencahayaan alami dan perabot lengkap di kawasan Jl. Kaliurang.',
  },
  {
    id: 'unit-2',
    number: '2',
    type: 'Standard AC',
    price: 1500000,
    priceQuarterly: 4200000,
    size: '3 × 4 m',
    status: 'AVAILABLE',
    image: '/assets/kost/kamar-kasur.jpg',
    features: ['AC 1 PK', 'Wi-Fi 50 Mbps', 'TV Android', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'],
    description:
      'Ruang pribadi yang rapi dan sejuk, cocok untuk beristirahat maupun fokus belajar dan bekerja.',
  },
  {
    id: 'unit-3',
    number: '3',
    type: 'Standard AC',
    price: 1500000,
    priceQuarterly: 4200000,
    size: '3 × 4 m',
    status: 'OCCUPIED',
    image: '/assets/kost/kamar-ac-meja.jpg',
    features: ['AC 1 PK', 'Wi-Fi 50 Mbps', 'TV Android', 'Double bed', 'Kamar mandi dalam', 'Meja & lemari'],
    description: 'Kamar praktis dengan perabot lengkap untuk tinggal dengan nyaman.',
  },
]
