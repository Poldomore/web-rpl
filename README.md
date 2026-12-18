# Masakin Web

Web pemesanan katering sesuai `prd.md` dan `flow.md`: Astro 7 (Vite, SSR lewat `@astrojs/node`, island React untuk bagian interaktif) + SQLite (`better-sqlite3`, file `data/masakin.db`, dibuat dan di-seed otomatis).

## Menjalankan

Butuh Node.js ≥ 22.12.

```powershell
npm install
copy .env.example .env.local   # lalu isi AUTH_SECRET dan PAYMENT_WEBHOOK_SECRET
npm run dev                    # http://localhost:3000
npm run build; npm start       # production (dist/server/entry.mjs)
```

- Admin: `/admin`. Akun awal diambil dari `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@masakin.test` / `masakin123`, **ganti sebelum online**).
- Tes: `npm test` (perhitungan harga, nomor HP, tanggal), lalu `node scripts/e2e.mjs` saat server jalan (kriteria penerimaan PRD §12).

## Payment gateway

Midtrans/Xendit belum diputuskan (PRD §14 #9), jadi `PAYMENT_GATEWAY=sandbox` memakai gateway simulasi dengan kontrak yang sama: transaksi → QR/redirect → **webhook bertanda tangan HMAC** ke `/api/webhooks/payment` → server cek signature + nominal (idempoten). Di halaman bayar ada tombol "Simulasikan berhasil/gagal". Untuk go-live, isi `createTransaction()` dan pemetaan payload webhook di `src/lib/gateway.ts`.

## Struktur

- `src/pages/…`: halaman pelanggan (`/`, `/paket`, `/paket/[slug]`, `/keranjang`, `/checkout`, `/bayar/[po]`, `/berhasil/[po]`)
- `src/pages/admin/…`: login, dashboard, kelola paket, daftar & detail PO, pengaturan. Form admin di-POST ke halamannya sendiri; logikanya di `src/lib/admin.ts`, cek login di `src/middleware.ts`
- `src/pages/api/…`: checkout, status polling, retry, webhook, upload foto
- `src/components/*.tsx`: island React (keranjang, checkout, halaman bayar). State keranjang ada di `src/components/cart.tsx` dan dibagi antar island
- `src/lib/pricing.ts`: rumus harga PRD §6.1 (dipakai client untuk preview, server sebagai sumber kebenaran)
