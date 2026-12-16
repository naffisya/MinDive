# Mindive - Personal Wellbeing Intelligence

**Pahami pola diri, tingkatkan kesejahteraan.**

Mindora membantu pengguna memahami pola antara emosi, aktivitas, dan kebiasaan sehari-hari tanpa membuat diagnosis atau klaim sebab-akibat.

## Tech Stack
- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS
- **Backend API:** Express REST API (`D:\mindive\mindive-backend`)
- **Database/Auth:** Supabase (diakses backend; frontend tidak memakai service-role key)

## Struktur Route berdasarkan PRD
- `src/app/(public)`: Landing, informasi produk, kebijakan privasi, Support Center.
- `src/app/(auth)`: Login, registrasi, verifikasi email, dan pemulihan akun.
- `src/app/(user)`: Onboarding, dashboard, Daily Mind Check, jurnal, insight, warning, recovery, Companion, reflection, dan settings.
- `src/app/(admin)`: Overview, manajemen pengguna/konten/laporan, dan monitoring sistem.
- `src/components`: Komponen antarmuka per area produk.
- `src/lib/api.ts`: Helper HTTP untuk backend, termasuk autentikasi dan refresh sesi.

## Menjalankan Lokal
1. Jalankan backend di terminal pertama:
   ```powershell
   cd D:\mindive\mindive-backend
   npm run dev
   ```
2. Pastikan `mindive_frontend/.env.local` memuat URL API lokal:
   ```dotenv
   NEXT_PUBLIC_API_URL=http://localhost:4000/api
   ```
3. Jalankan frontend di terminal kedua:
   ```powershell
   cd D:\mindive\mindive_frontend
   npm run dev
   ```
4. Buka `http://localhost:3000`. Untuk dokumentasi endpoint, buka `http://localhost:4000/api/docs`.

Jika `NEXT_PUBLIC_API_URL` diubah, restart server Next.js agar konfigurasi environment dimuat ulang.

## Navigasi
- Route publik: `/`, `/about`, `/features`, `/privacy`, `/support`, `/support/[slug]`.
- Route autentikasi: `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`.
- Route pengguna dan admin mengikuti sitemap di `D:\\PRD-Mindora.md`.
- `/workspace` hanya redirect kompatibilitas ke `/login`; `/workspace?preview=1` meneruskan ke pratinjau dashboard.
- Pratinjau dashboard memakai data lokal dan tidak tersimpan ke akun maupun backend.

## Integrasi API
- Request browser dikirim ke `/api-proxy` dan diteruskan Next.js ke `NEXT_PUBLIC_API_URL`. Ini menghindari CORS lintas-origin tanpa mengubah konfigurasi backend.
- `src/lib/api.ts` menyediakan request terpusat, Bearer token, refresh token saat sesi kedaluwarsa, dan penanganan respons/error API.
- UI menghubungkan autentikasi, onboarding, dashboard, Daily Mind Check, jurnal, insight, warning, Recovery Plan, AI Companion, Weekly Reflection, Support Center, settings, dan panel admin.
- Sesi token disimpan di `sessionStorage` dan berakhir saat sesi tab browser ditutup.
- Backend tidak diubah.

## Keamanan
- Jangan menaruh `SUPABASE_SERVICE_ROLE_KEY`, password database, atau Gemini API key di frontend maupun `NEXT_PUBLIC_*`.
- `NEXT_PUBLIC_API_URL` aman untuk URL base API lokal/publik, bukan untuk secrets.
- Jangan commit `.env.local` atau `.env`.
