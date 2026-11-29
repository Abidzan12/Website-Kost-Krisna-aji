# Kost Krisna Aji

Monorepo Full-Stack untuk platform **Kost Krisna Aji** (Sleman, DI Yogyakarta).

## Struktur Proyek

- `frontend/` — Aplikasi web React + Vite (halaman publik, widget chatbot, dan dashboard pengelola `/admin/*`).
- `backend/` — REST API Express + PostgreSQL (`/api/v1`) dengan validasi Joi dan autentikasi JWT.
- `prd_kost_krisna_aji_fullstack.md` — Dokumen kebutuhan produk utama (PRD).
- `design-system/` — Panduan sistem desain Kost Krisna Aji.

## Setup Lokal

### 1. Siapkan Database PostgreSQL & Backend

1. Masuk ke folder backend dan instal dependensi:
   ```bash
   cd backend
   npm install
   ```
2. Salin konfigurasi environment dan sesuaikan `DATABASE_URL` serta `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. Jalankan skema DDL PostgreSQL (`backend/database/schema.sql`) ke database `kost_krisna_aji`:
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   ```
4. Isi data awal (1 admin demo, 10 kamar `A-01` s.d. `B-05`, 7 booking sintetis, dan 6 penyewa sintetis):
   ```bash
   npm run seed
   ```
5. Jalankan backend (default port `3001`):
   ```bash
   npm run dev
   ```

### 2. Jalankan Frontend

1. Masuk ke folder frontend dan instal dependensi:
   ```bash
   cd frontend
   npm install
   ```
2. Salin konfigurasi environment (default API mengarah ke `http://localhost:3001/api/v1`):
   ```bash
   cp .env.example .env
   ```
3. Jalankan dev server Vite:
   ```bash
   npm run dev
   ```

## Verifikasi & Pengujian

- **Backend syntax & tests:**
  ```bash
  cd backend
  npm run lint
  npm test
  ```
- **Frontend lint & production build:**
  ```bash
  cd frontend
  npm run lint
  npm run build
  ```

## Catatan Integrasi

- Deployment sengaja ditunda sampai fitur lokal dan integrasi antar aplikasi stabil.
- Integrasi service AI (divisi AE) sementara didukung lewat `AI_MOCK_MODE=true`; saat dimatikan, backend memanggil `${AI_SERVICE_URL}/api/v1/chat` (dengan fallback ke `/predict` atau `/chat`) dan mencatat riwayat ke tabel `chat_histories`.
- Dasbor analitik Streamlit (divisi DS) dapat disematkan di `/admin/analytics` dengan mengatur `VITE_STREAMLIT_DASHBOARD_URL` di `frontend/.env`.
