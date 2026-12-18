# Masakin Web

Web pemesanan katering sesuai `prd.md` dan `flow.md`: Next.js 15 (App Router) + SQLite (`better-sqlite3`, file `data/masakin.db`, dibuat dan di-seed otomatis).

## Menjalankan

```powershell
npm install
copy .env.example .env.local   # lalu isi AUTH_SECRET dan PAYMENT_WEBHOOK_SECRET
npm run dev                    # http://localhost:3000
```

- Admin: `/admin`. Akun awal diambil dari `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@masakin.test` / `masakin123`, **ganti sebelum online**).
- Tes: `npm test` (perhitungan harga, nomor HP, tanggal), lalu `node scripts/e2e.mjs` saat server jalan (kriteria penerimaan PRD §12).

## Payment gateway

Midtrans/Xendit belum diputuskan (PRD §14 #9), jadi `PAYMENT_GATEWAY=sandbox` memakai gateway simulasi dengan kontrak yang sama: transaksi → QR/redirect → **webhook bertanda tangan HMAC** ke `/api/webhooks/payment` → server cek signature + nominal (idempoten). Di halaman bayar ada tombol "Simulasikan berhasil/gagal". Untuk go-live, isi `createTransaction()` dan pemetaan payload webhook di `lib/gateway.ts`.

## Struktur

- `app/(shop)/…`: halaman pelanggan (`/`, `/paket`, `/paket/[slug]`, `/keranjang`, `/checkout`, `/bayar/[po]`, `/berhasil/[po]`)
- `app/admin/…`: login, dashboard, kelola paket, daftar & detail PO, pengaturan (server actions di `app/admin/actions.ts`)
- `app/api/…`: checkout, status polling, retry, webhook, upload foto
- `lib/pricing.ts`: rumus harga PRD §6.1 (dipakai client untuk preview, server sebagai sumber kebenaran)
