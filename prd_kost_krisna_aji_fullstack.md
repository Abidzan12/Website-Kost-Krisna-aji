# Product Requirements Document (PRD) — Kost Krisna Aji Web Platform (Full-Stack Division)

- **Project ID:** `A26-CS245` (Asah 2026 Capstone Project)
- **Partner UMKM:** Kost Krisna Aji (Sleman, Daerah Istimewa Yogyakarta)
- **Target Division:** AI Full-Stack Developer (`FS`)
- **Full-Stack Developers:** M. Abidzan Al Gifari (`FS015B6Y0926`), Muhammad Rafli Dharmanda Andoyo (`FS015B6Y1234`)
- **Cross-Division Collaborators:**
  - Data Science (`DS`): Hisyam L Baihaqi (`DS297B6Y0737`), Rafael Rajendra Riantoputra (`DS239B6Y1473`)
  - Next-Gen AI Engineer (`AE`): Highriel Septyo Rantepulung (`AE239B6Y0732`), Jonathan Christiano (`AE239B6Y0846`)
- **Implementation Window:** 19 November 2026 – 20 Desember 2026

## 1. Directives for AI Coding Agent

1. **Scope Boundary:** Execute only **Full-Stack (`FS`)** tasks (`frontend/` and `backend/`). Do not train Machine Learning models or build Python Streamlit apps unless generating mock endpoints for local integration testing.
2. **Code Hygiene:** Write clean, modular, self-documenting code. **Do not add inline comments to code files.**
3. **Decoupled Architecture:** Build `frontend` and `backend` as two separate applications in a monorepo or multi-folder workspace (`/frontend` and `/backend`) communicating strictly over HTTP REST API calls using **Axios**.
4. **Database Mandate (PostgreSQL Only):** Use **PostgreSQL** (`pg` driver / Prisma ORM with `DATABASE_URL`) as the sole relational database for both local development and production deployment (Neon / Supabase). Leverage native PostgreSQL types (`UUID`, `JSONB`, `TIMESTAMPTZ`, and transactional queries `BEGIN ... COMMIT`).
5. **API Convention & Validation:** Prefix all backend REST endpoints with `/api/v1/`. Validate every incoming request (`body`, `query`, `params`) on the backend using **Joi** schema validation before executing controller logic.
6. **AI & Data Science Integration Rules:**
   - The Frontend must **never** call the Gen AI service or external LLM APIs directly. All chat messages must go from Frontend → Backend Express (`POST /api/v1/chat`) → Gen AI FastAPI/Flask service, and the Backend must persist every chat interaction into PostgreSQL (`chat_histories`).
   - Support a configurable `AI_MOCK_MODE=true` environment flag in the Backend so the Full-Stack app works end-to-end even when the external Gen AI FastAPI service is offline or under development.
   - Provide an embedded analytics view in the Admin Dashboard (`/admin/analytics`) that embeds the Data Science team's Streamlit dashboard URL (`VITE_STREAMLIT_DASHBOARD_URL`) alongside native summary cards and a CSV export endpoint (`GET /api/v1/analytics/export-csv`) matching the Data Science schema.
7. **Zero Dead UI Elements:** Every button, filter, form, and navigation link rendered in the UI must be functional. Do not render placeholder buttons, dead links, or "Coming Soon" pages.

## 2. Business Context & Problem Statement

**Kost Krisna Aji** adalah usaha penyewaan kamar kos di Jl. Kaliurang, Dayu, Sinduharjo, Kec. Ngaglik, Kabupaten Sleman, DI Yogyakarta yang dikelola oleh Bapak Franciscus Xaverius Krisna Aji Sigit. Kos ini memiliki fasilitas lengkap (AC 1 PK, Wi-Fi 100 Mbps, TV, kasur *double bed*, kamar mandi dalam, meja, lemari, dapur/alat masak bersama, serta area parkir motor dan mobil).

**Masalah Utama UMKM:**
1. Belum memiliki website resmi sebagai media promosi dan pusat informasi ketersediaan kamar, sehingga promosi kamar kosong masih dilakukan manual di media sosial dan membutuhkan waktu 1–2 minggu untuk terisi kembali (melebihi target maksimal 1 minggu).
2. Proses tanya-jawab calon penyewa serta pengajuan jadwal survei dan *booking* masih dilayani satu per satu secara manual melalui WhatsApp.
3. Pencatatan data penyewa aktif, tanggal masuk, dan jadwal jatuh tempo pembayaran sewa bulanan masih ditulis manual di buku fisik sehingga rawan salah catat.

**Tujuan Solusi Full-Stack:**
Menyediakan aplikasi web responsif yang memusatkan promosi serta informasi ketersediaan kamar secara *real-time*, mengotomatiskan pengajuan survei dan *booking* kamar secara online, mengintegrasikan widget AI Chatbot 24/7 di sisi pengunjung, serta menyediakan Dashboard Admin bagi pengelola untuk mencatat penyewa, memantau jatuh tempo, dan melihat Dasbor Analitik Bisnis.

## 3. Out of Scope (Tidak Dikerjakan oleh Divisi FS)

- Sistem pembayaran otomatis (*payment gateway* perbankan atau *e-wallet*) dan pembuatan faktur pajak otomatis.
- Fitur atau halaman pelaporan keluhan fasilitas kamar di website.
- Integrasi sinkronisasi stok kamar dua arah secara otomatis ke marketplace/media sosial pihak ketiga (Mamikos, Instagram, TikTok, Facebook).
- Model prediksi/forecasting Machine Learning pada sisi Data Science.
- Aplikasi *mobile native* (Android/iOS).

## 4. Technical Stack & Architecture

| Layer | Technology | Requirement Source |
| :--- | :--- | :--- |
| **Frontend Bundler & Framework** | Vite + React (JavaScript/TypeScript) | Side Quest FS: Module bundler |
| **Frontend Styling & UI** | Tailwind CSS + Modern UI Components (Lucide Icons, responsive layout) | Side Quest FS: CSS framework & modern UI |
| **HTTP Client** | Axios (centralized instance with interceptors) | Side Quest FS: Networking calls via Axios |
| **Backend Framework** | Node.js + Express.js | Side Quest FS: Express & `/api/v1/resource` |
| **Input Validation** | Joi (middleware validation on all POST/PUT/PATCH/query inputs) | Side Quest FS: Schema validation (Joi) |
| **Database** | **PostgreSQL** (`pg` / Prisma ORM, hosted on Neon or Supabase) | Side Quest FS: Persistent data storage |
| **Authentication** | JWT (JSON Web Token) + `bcrypt` password hashing for Admin routes | Main Quest FS: Admin operational security |
| **Deployment Target** | Vercel / Netlify / Cloudflare Pages (Frontend), Render / Railway (Backend), Neon / Supabase (PostgreSQL) | Main & Side Quest FS: Public online access |

## 5. User Roles & End-to-End Workflows

### 5.1. Calon Penyewa / Pengunjung Publik (Tanpa Login)
1. Membuka **Dashboard Utama Website (`/`)** untuk melihat profil Kost Krisna Aji, ringkasan jumlah kamar yang tersedia saat ini, keunggulan fasilitas kos, lokasi peta, dan panduan cara memesan kamar.
2. Membuka **Katalog Kamar (`/rooms`)** untuk melihat daftar kamar, memfilter berdasarkan status ketersediaan (`Tersedia` / `Terisi`), dan melihat detail spesifikasi serta harga kamar (`/rooms/:id`).
3. Mengajukan pertanyaan seputar fasilitas, harga, lokasi, atau aturan kos melalui **Widget AI Chatbot** di pojok kanan bawah layar.
4. Mengisi **Formulir Pengajuan Survei / Booking Online** pada kamar yang berstatus `Tersedia`, menerima validasi input secara langsung, dan mendapatkan tanda status pengajuan (`Sedang Diproses` → `Berhasil Disimpan` beserta kode referensi booking).

### 5.2. Pengelola Kos / Admin (Wajib Login)
1. Login melalui halaman **Admin Login (`/admin/login`)**.
2. Melihat **Dashboard Utama Admin (`/admin/dashboard`)** yang menampilkan kartu ringkasan operasional: Total Kamar, Kamar Tersedia, Kamar Terisi, Pengajuan Booking Baru (`PENDING`), serta Tabel Pengingat Penyewa yang Mendekati/Melewati Jatuh Tempo Sewa.
3. Mengelola **Daftar Pengajuan Survei & Booking (`/admin/bookings`)**:
   - Jika Admin menekan **Setujui (`APPROVED`)**: dijalankan dalam satu transaksi PostgreSQL (`BEGIN ... COMMIT`) di mana status booking berubah menjadi `APPROVED`, status kamar otomatis berubah menjadi `OCCUPIED` (`Terisi`), dan sistem otomatis membuat data penyewa baru di tabel `tenants` beserta tanggal jatuh tempo bulan berikutnya.
   - Jika Admin menekan **Tolak (`REJECTED`)**: status booking berubah menjadi `REJECTED` dan status kamar tetap `AVAILABLE` (`Tersedia`).
4. Mengelola **Data Kamar (`/admin/rooms`)** dan **Pencatatan Penyewa & Jatuh Tempo (`/admin/tenants`)**:
   - Memperbarui tanggal jatuh tempo dan status pembayaran saat penyewa memperpanjang sewa bulanan.
   - Menandai penyewa keluar (**Check-out / Selesai Sewa**), yang secara otomatis mengubah status kamar di PostgreSQL kembali menjadi `AVAILABLE` (`Tersedia`).
5. Membuka **Halaman Dasbor Analitik Bisnis (`/admin/analytics`)** untuk memantau visualisasi tingkat okupansi, pendapatan, status sewa, efektivitas kanal promosi (dari hasil tim Data Science / Streamlit), serta mengunduh CSV data operasional terbaru.

## 6. PostgreSQL Database Schema Specification

### 6.1. Table Definitions

#### Table: `admins`
| Column | PostgreSQL Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique admin identifier |
| `username` | `VARCHAR(50)` | `UNIQUE NOT NULL` | Admin login username |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Bcrypt hashed password |
| `name` | `VARCHAR(100)` | `NOT NULL` | Display name (e.g., Franciscus Xaverius Krisna Aji Sigit) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Record creation timestamp |

#### Table: `rooms`
| Column | PostgreSQL Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique room identifier |
| `room_number` | `VARCHAR(20)` | `UNIQUE NOT NULL` | Room code/number (e.g., `A-01`, `A-02`, `B-01`) |
| `room_type` | `VARCHAR(50)` | `NOT NULL` | Room category (e.g., `Deluxe AC`, `Standard AC`) |
| `price_monthly` | `INTEGER` | `NOT NULL CHECK (price_monthly > 0)` | Monthly rent in IDR (e.g., `1500000`) |
| `status` | ` VARCHAR(20)` | `NOT NULL DEFAULT 'AVAILABLE'` | `'AVAILABLE'` (Tersedia) or `'OCCUPIED'` (Terisi) |
| `size_sqm` | `VARCHAR(20)` | `NOT NULL` | Room dimensions (e.g., `4x4 m`) |
| `facilities` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | JSONB array (`["AC 1 PK", "Wi-Fi 100 Mbps", "TV", "Double Bed", "Kamar Mandi Dalam", "Meja & Lemari"]`) |
| `description` | `TEXT` | `NULL` | Detailed promotional description |
| `image_url` | `VARCHAR(500)` | `NULL` | Room photo URL |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last status update timestamp |

#### Table: `bookings`
| Column | PostgreSQL Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique booking identifier |
| `booking_code` | `VARCHAR(25)` | `UNIQUE NOT NULL` | Human-readable code (e.g., `KKA-202611-001`) |
| `room_id` | `UUID` | `NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT` | Target room |
| `booking_type` | `VARCHAR(20)` | `NOT NULL` | `'SURVEY'` (Survei Lokasi) or `'BOOKING'` (Booking Kamar) |
| `applicant_name` | `VARCHAR(100)` | `NOT NULL` | Full name of prospective tenant |
| `whatsapp_number` | `VARCHAR(20)` | `NOT NULL` | Active WhatsApp number (`08...` or `+628...`) |
| `planned_date` | `DATE` | `NOT NULL` | Planned survey date or move-in date |
| `duration_months` | `INTEGER` | `NOT NULL DEFAULT 1 CHECK (duration_months BETWEEN 1 AND 24)` | Planned rental duration in months |
| `promo_source` | `VARCHAR(30)` | `NOT NULL` | `'Website'`, `'Instagram'`, `'Facebook'`, `'TikTok'`, `'Mamikos'`, `'Lainnya'` |
| `notes` | `TEXT` | `NULL` | Optional note from prospective tenant |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'PENDING'` | `'PENDING'`, `'APPROVED'`, `'REJECTED'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Submission timestamp |

#### Table: `tenants`
| Column | PostgreSQL Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique tenant record identifier |
| `room_id` | `UUID` | `NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT` | Occupied room |
| `booking_id` | `UUID` | `NULL REFERENCES bookings(id) ON DELETE SET NULL` | Originating booking record if created from online booking |
| `tenant_name` | `VARCHAR(100)` | `NOT NULL` | Active tenant name (use synthetic/dummy names in public demo) |
| `whatsapp_number` | `VARCHAR(20)` | `NOT NULL` | Tenant contact number |
| `entry_date` | `DATE` | `NOT NULL` | Check-in / start of lease date |
| `due_date` | `DATE` | `NOT NULL` | Next monthly rent due date |
| `rent_amount` | `INTEGER` | `NOT NULL CHECK (rent_amount > 0)` | Monthly rent amount in IDR |
| `payment_status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'PAID'` | `'PAID'` (Lunas), `'DUE_SOON'` (Segera Jatuh Tempo), `'OVERDUE'` (Menunggak) |
| `lease_status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'ACTIVE'` | `'ACTIVE'` (Menghuni) or `'ENDED'` (Sudah Keluar) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last update timestamp |

#### Table: `chat_histories`
| Column | PostgreSQL Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique chat log identifier |
| `session_id` | `VARCHAR(64)` | `NOT NULL` | Anonymous client session ID generated on frontend |
| `user_message` | `TEXT` | `NOT NULL` | Question sent by visitor |
| `predicted_intent` | `VARCHAR(50)` | `NOT NULL` | Intent label returned by AE model (e.g., `fasilitas`, `harga_ketersediaan`, `booking_aturan`, `out_of_context`) |
| `bot_reply` | `TEXT` | `NOT NULL` | Generated RAG answer returned to visitor |
| `is_fallback` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | `true` if reply came from backend error fallback |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Interaction timestamp |

### 6.2. Reference PostgreSQL DDL (`schema.sql`)

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_number VARCHAR(20) UNIQUE NOT NULL,
  room_type VARCHAR(50) NOT NULL,
  price_monthly INTEGER NOT NULL CHECK (price_monthly > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'OCCUPIED')),
  size_sqm VARCHAR(20) NOT NULL,
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  image_url VARCHAR(500),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code VARCHAR(25) UNIQUE NOT NULL,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  booking_type VARCHAR(20) NOT NULL CHECK (booking_type IN ('SURVEY', 'BOOKING')),
  applicant_name VARCHAR(100) NOT NULL,
  whatsapp_number VARCHAR(20) NOT NULL,
  planned_date DATE NOT NULL,
  duration_months INTEGER NOT NULL DEFAULT 1 CHECK (duration_months BETWEEN 1 AND 24),
  promo_source VARCHAR(30) NOT NULL CHECK (promo_source IN ('Website', 'Instagram', 'Facebook', 'TikTok', 'Mamikos', 'Lainnya')),
  notes TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  tenant_name VARCHAR(100) NOT NULL,
  whatsapp_number VARCHAR(20) NOT NULL,
  entry_date DATE NOT NULL,
  due_date DATE NOT NULL,
  rent_amount INTEGER NOT NULL CHECK (rent_amount > 0),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID' CHECK (payment_status IN ('PAID', 'DUE_SOON', 'OVERDUE')),
  lease_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (lease_status IN ('ACTIVE', 'ENDED')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id VARCHAR(64) NOT NULL,
  user_message TEXT NOT NULL,
  predicted_intent VARCHAR(50) NOT NULL,
  bot_reply TEXT NOT NULL,
  is_fallback BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_tenants_lease_status ON tenants(lease_status);
CREATE INDEX IF NOT EXISTS idx_tenants_due_date ON tenants(due_date);
CREATE INDEX IF NOT EXISTS idx_chat_histories_session ON chat_histories(session_id);
```

## 7. RESTful API Specification (`/api/v1`)

All responses must use a consistent JSON envelope:
```json
{
  "status": "success",
  "message": "Human-readable status message in Indonesian",
  "data": {}
}
```
Error responses (`400`, `401`, `404`, `500`, `503`) must return:
```json
{
  "status": "error",
  "message": "Pesan kesalahan yang jelas dalam Bahasa Indonesia",
  "errors": [
    { "field": "whatsapp_number", "message": "Nomor WhatsApp wajib diawali 08 atau +628 dan terdiri dari 10-15 digit" }
  ]
}
```

### 7.1. Public Endpoints

| Method | Endpoint | Purpose | Joi Validation & Behavior |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/rooms` | Fetch all rooms with optional query filter `?status=AVAILABLE&type=Deluxe` | Validate optional `status` (`AVAILABLE`, `OCCUPIED`) and `search`. Return room list plus summary counts (`total`, `available`, `occupied`). |
| `GET` | `/api/v1/rooms/:id` | Fetch single room detail | Validate UUID `id`. Return `404` if room does not exist. |
| `POST` | `/api/v1/bookings` | Submit survey or room booking request | **Joi Schema:** `room_id` (UUID required), `booking_type` (`SURVEY` \| `BOOKING`), `applicant_name` (min 3 chars), `whatsapp_number` (regex `/^(\+62\|62\|0)8[1-9][0-9]{7,11}$/`), `planned_date` (ISO date >= today), `duration_months` (int 1–24), `promo_source` (required enum), `notes` (optional max 500 chars). Verify room status is `AVAILABLE` before saving. |
| `POST` | `/api/v1/chat` | Send visitor message to Gen AI Chatbot via Backend | **Joi Schema:** `session_id` (required string), `message` (required string, trimmed, min 2 chars, max 500 chars). Forward to `process.env.AI_SERVICE_URL/api/v1/chat` with a 10-second timeout. Save result to PostgreSQL `chat_histories`. If AI service fails/times out, return graceful fallback response (`200` with `is_fallback: true` or `503` with clear Indonesian message) so frontend never crashes. |

### 7.2. Admin Endpoints (Protected by JWT Bearer Token)

| Method | Endpoint | Purpose | Joi Validation & Behavior |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate pengelola kos | **Joi Schema:** `username` (required), `password` (required). Return JWT token and admin profile. |
| `GET` | `/api/v1/dashboard/summary` | Fetch Admin Dashboard KPIs | Return counts (`total_rooms`, `available_rooms`, `occupied_rooms`, `pending_bookings`), recent bookings, due-soon/overdue tenants, and channel distribution (`promo_source`). |
| `POST` | `/api/v1/rooms` | Create new room | Validate room fields via Joi. |
| `PUT` | `/api/v1/rooms/:id` | Update room details or status | Validate room fields via Joi. |
| `GET` | `/api/v1/bookings` | List all bookings (`?status=PENDING`) | Return bookings joined with `room_number` and `price_monthly`. |
| `PATCH` | `/api/v1/bookings/:id/status` | Approve or reject a booking | **Joi Schema:** `status` (`APPROVED` \| `REJECTED`), `entry_date` (optional), `due_date` (optional). If `APPROVED`, run PostgreSQL transaction (`BEGIN ... COMMIT`): update booking status → set room `status = 'OCCUPIED'` → insert active record in `tenants`. |
| `GET` | `/api/v1/tenants` | List all tenants (`?lease_status=ACTIVE`) | Return tenants with dynamically calculated days until `due_date`. |
| `POST` | `/api/v1/tenants` | Manually add tenant record | **Joi Schema:** `room_id`, `tenant_name`, `whatsapp_number`, `entry_date`, `due_date`, `rent_amount`, `payment_status`. Set room `status = 'OCCUPIED'`. |
| `PATCH` | `/api/v1/tenants/:id` | Renew lease / update due date / check-out tenant | **Joi Schema:** `due_date`, `payment_status`, `lease_status` (`ACTIVE` \| `ENDED`). If `lease_status` becomes `ENDED`, automatically set the associated room's `status = 'AVAILABLE'`. |
| `GET` | `/api/v1/analytics/export-csv` | Export operational dataset as CSV for Data Science | Query PostgreSQL and generate downloadable CSV containing room occupancy, booking conversion, rent revenue, lease status, and payment status columns matching the Data Science team's Streamlit upload schema. |

## 8. Cross-Division Integration Contracts

### 8.1. Contract with Next-Gen AI Engineer (`AE`) Service
- **Endpoint Called by Backend Express:** `POST ${AI_SERVICE_URL}/predict` or `POST ${AI_SERVICE_URL}/chat`
- **Request Payload Sent from Backend Express to AE Service:**
```json
{
  "session_id": "sess_98a7bc",
  "message": "Apakah kamar masih ada yang kosong dan boleh bawa mobil?"
}
```
- **Expected Response Payload from AE Service:**
```json
{
  "status": "success",
  "intent": "ketersediaan_dan_fasilitas",
  "confidence": 0.94,
  "reply": "Saat ini tersedia kamar kosong di Kost Krisna Aji. Setiap kamar dilengkapi AC 1 PK, Wi-Fi 100 Mbps, TV, kasur double bed, kamar mandi dalam, serta tersedia area parkir mobil dan motor.",
  "is_out_of_context": false
}
```

### 8.2. Contract with Data Science (`DS`) Streamlit Dashboard
- **Frontend Integration (`/admin/analytics`):**
  - Embed the deployed Streamlit dashboard URL (`VITE_STREAMLIT_URL`) inside a responsive container (`<iframe src="${VITE_STREAMLIT_URL}?embed=true" />`) with a fallback link to open in a new tab and native KPI summary cards rendered above it.
  - Provide a one-click **"Unduh CSV Operasional untuk Streamlit"** button connected to `GET /api/v1/analytics/export-csv` so the manager can upload fresh data directly into the Streamlit `st.file_uploader` widget.

## 9. Frontend Pages & UX State Requirements

Every interactive action must visually display **3 explicit states** (Main Quest FS requirement):
1. **Processing / Loading State:** Disable submit buttons and show a spinner with Indonesian text (`"Memproses pengajuan..."`, `"Mengirim pesan ke asisten AI..."`, `"Menyimpan perubahan..."`).
2. **Success State:** Clear green badge/toast banner with actionable confirmation (e.g., `"Pengajuan booking berhasil dikirim! Kode Booking Anda: KKA-202611-004"`).
3. **Error State:** Clear red alert banner or field-level validation message explaining what went wrong and how to fix it (e.g., `"Nomor WhatsApp belum diisi atau format tidak sesuai"` or `"Layanan Asisten AI sedang sibuk, silakan coba beberapa saat lagi"`).

### Page Inventory:
1. **`/` (Dashboard Utama Website / Beranda Promosi):**
   - Hero banner Kost Krisna Aji + tombol cepat *"Lihat Kamar Tersedia"* & *"Tanya Asisten AI"*.
   - Live availability bar (Total Kamar, Kamar Tersedia, Kamar Terisi).
   - Grid fasilitas kos (AC 1 PK, Wi-Fi 100 Mbps, TV, Double Bed, Kamar Mandi Dalam, Meja & Lemari, Dapur Bersama, Parkir Mobil & Motor).
   - Panduan 3 langkah mudah memesan kamar (Pilih Kamar → Isi Form Survei/Booking → Konfirmasi Pengelola).
   - Informasi lokasi & jam operasional survei (Jl. Kaliurang, Dayu, Sinduharjo, Kec. Ngaglik, Sleman).
2. **`/rooms` (Katalog Promosi Kamar):**
   - Filter bar (`Semua`, `Tersedia`, `Terisi`) & pencarian tipe kamar.
   - Grid kartu kamar dengan foto, harga/bulan, badge status warna (`Hijau = Tersedia`, `Abu/Merah = Terisi`), daftar fasilitas, dan tombol *"Ajukan Survei / Booking"* (aktif untuk kamar `Tersedia`).
3. **`/rooms/:id` & Modal/Halaman Booking (`/book/:roomId`):**
   - Rincian lengkap kamar dan formulir pengajuan Survei Lokasi / Booking Kamar dengan validasi input *client-side* & *server-side*.
4. **Global Floating Component (`<ChatbotWidget />`):**
   - Tampil di seluruh halaman publik, memiliki tombol *quick-reply* pertanyaan populer (*"Berapa harga sewa kamar?"*, *"Apa saja fasilitas kamar?"*, *"Bagaimana cara booking?"*), indikator *typing/loading*, dan riwayat pesan selama sesi berlangsung.
5. **`/admin/login` (Login Pengelola):**
   - Form autentikasi pengelola beserta informasi akun demo untuk pengujian Asesor.
6. **`/admin/dashboard` (Dashboard Utama Admin):**
   - 4 Kartu KPI (Total Kamar, Kamar Tersedia, Pengajuan Booking Menunggu, Penyewa Dekat Jatuh Tempo).
   - Tabel Pengajuan Booking Terbaru (dengan tombol cepat *Setujui* / *Tolak*) & Tabel Pengingat Jatuh Tempo Sewa.
7. **`/admin/bookings` & `/admin/tenants` & `/admin/rooms` (Manajemen Operasional Kos):**
   - Tabel pengelolaan status booking, pencatatan penyewa aktif, pembaruan tanggal jatuh tempo bulanan, tombol *Selesaikan Sewa / Check-out*, dan pengelolaan data kamar.
8. **`/admin/analytics` (Dasbor Analitik Bisnis):**
   - Ringkasan metrik bisnis, tombol unduh CSV operasional (`GET /api/v1/analytics/export-csv`), dan tampilan interaktif Dasbor Analitik Streamlit dari tim Data Science.

## 10. Seed Data & Privacy Compliance

- **Zero Real PII:** Never seed or commit real tenant identity cards (KTP), real personal phone numbers of tenants, or private family financial statements.
- **PostgreSQL Seeder (`npm run seed`):** Include a deterministic PostgreSQL seeder script that populates:
  - 1 default admin account for testing/demo (`admin` / configurable via `.env`).
  - 10–12 realistic rooms at Kost Krisna Aji (`A-01` to `B-06`) with accurate facilities (`JSONB`: AC 1 PK, Wi-Fi 100 Mbps, TV, Double Bed, Kamar Mandi Dalam) and mixed `AVAILABLE` / `OCCUPIED` statuses.
  - 6–8 synthetic tenant records with varied `due_date` values (`PAID`, `DUE_SOON`, `OVERDUE`) and synthetic bookings across different `promo_source` channels (`Instagram`, `Website`, `Facebook`, `TikTok`, `Mamikos`) so the Admin Dashboard and Analytics look rich and realistic immediately upon deployment.

## 11. Acceptance Criteria & Testing Checklist (FS Division)

- [ ] Frontend (Vite + React + Tailwind) and Backend (Express) run in decoupled directories and communicate exclusively via Axios.
- [ ] Backend connects to PostgreSQL via `DATABASE_URL` and initializes all 5 tables (`admins`, `rooms`, `bookings`, `tenants`, `chat_histories`).
- [ ] All Backend routes follow `/api/v1/...` naming and validate inputs with Joi schemas.
- [ ] Submitting empty or malformed booking fields returns `400 Bad Request` with clear Indonesian validation messages.
- [ ] Approving a booking executes a PostgreSQL transaction that updates the room status to `OCCUPIED` and creates an active tenant record with a due date.
- [ ] Ending a tenant's lease automatically reverts the room status back to `AVAILABLE` in PostgreSQL.
- [ ] Chatbot widget sends messages to `/api/v1/chat`, logs responses to PostgreSQL `chat_histories`, and displays a friendly fallback message if the AI service is unreachable.
- [ ] Responsive layout works cleanly on both mobile (`375px` width) and desktop (`1280px+` width) viewports.
- [ ] Both `/frontend` and `/backend` include `.env.example` files and complete setup/deployment instructions in `README.md`.