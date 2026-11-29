# Kost Krisna Aji — Frontend

Aplikasi web publik dan dashboard admin untuk **Kost Krisna Aji** berbasis React 19, Vite, React Router, dan Axios.

## Menjalankan Secara Lokal

```bash
cp .env.example .env
npm install
npm run dev
```

## Environment Variables

- `VITE_API_URL` — Base URL REST API backend (default: `http://localhost:3001/api/v1`).
- `VITE_STREAMLIT_DASHBOARD_URL` — URL dasbor Streamlit tim Data Science untuk disematkan pada halaman `/admin/analytics` (opsional).

## Script Tersedia

- `npm run dev` — Menjalankan server pengembangan Vite.
- `npm run build` — Membangun bundle production ke `dist/`.
- `npm run lint` — Menjalankan ESLint untuk memeriksa kualitas kode.
- `npm run preview` — Pratinjau hasil build production secara lokal.
