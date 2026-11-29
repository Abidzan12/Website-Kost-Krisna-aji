# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React frontend with an Express + PostgreSQL backend. Deployment is intentionally deferred.

## Users

Calon penyewa yang mencari informasi kamar kos di area Sleman, serta pengelola Kost Krisna Aji yang mengelola kamar, pengajuan, dan penyewa melalui dashboard admin.

## Product Purpose

Platform resmi Kost Krisna Aji untuk memperkenalkan hunian, menampilkan ketersediaan kamar, menerima pengajuan survei atau booking, dan membantu pengelola mengoperasikan data kos secara terpusat.

## Positioning

Informasi kamar dan proses pengajuan yang lebih jelas dan terstruktur daripada percakapan manual, dengan tetap mempertahankan komunikasi langsung antara calon penyewa dan pengelola.

## Operating Context

Pengunjung menggunakan website tanpa login untuk mengenal kos, membandingkan kamar, lalu mengajukan survei atau booking. Admin menggunakan area terproteksi untuk memperbarui ketersediaan, memproses pengajuan, dan mencatat penyewa.

## Capabilities and Constraints

- Public pages: introduction, rooms catalogue, room detail, and booking form.
- Admin pages: login, dashboard, bookings, rooms, tenants, and analytics.
- Frontend and backend remain separate applications communicating over Axios REST APIs.
- PostgreSQL is the only relational database.
- Chatbot UI may be prepared, but the AE model integration is postponed.
- Deployment is postponed until local functionality and integration are stable.
- Payment gateway, complaints, marketplace synchronization, forecasting, and native mobile apps are out of scope.

## Brand Commitments

The product name is Kost Krisna Aji. The experience should feel trustworthy, calm, personal, and grounded in its Sleman location. The user selected an editorial hospitality direction and asked to avoid generic AI-generated interface patterns.

## Evidence on Hand

- Product requirements: `prd_kost_krisna_aji_fullstack.md`.
- Project Plan Google Docs supplied by the user.
- No verified tenant testimonials, professional property photography, or real tenant PII are available; these must not be fabricated as factual proof.

## Product Principles

1. Explain the place before asking visitors to act.
2. Make availability and room differences easy to understand.
3. Keep booking simple and transparent.
4. Use honest local information instead of invented social proof.
5. Keep operational workflows reliable for the manager.

## Accessibility & Inclusion

Responsive web layout must work at 375px and desktop widths. Interactive controls require visible focus, clear labels, non-color-only status cues, and explicit loading, success, and error states.
