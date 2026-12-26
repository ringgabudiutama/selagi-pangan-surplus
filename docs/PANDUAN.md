# SELAGI — Selagi Layak, Selagi Hemat

Aplikasi web SELAGI (Tim Arunika, Politeknik Negeri Malang) untuk **pembeli** dan **mitra toko**: Smart Inventory, katalog surplus, Surplus Bundle, checkout dengan slot pickup, simulasi pembayaran QRIS/e-wallet/VA, verifikasi pickup PIN/QR, dan laporan.

## Syarat
- Node.js 18 atau lebih baru (cek: `node -v`)

## Jalankan di VS Code
```bash
npm install
npm start
```
`npm start` otomatis membangun ulang aplikasi lalu menjalankan server. Buka **http://localhost:3000**. Mode ini lengkap: data tersimpan di server (`data.json`) dan **tersinkron real-time** ke semua perangkat yang membuka alamat yang sama.

Coba di HP lewat Wi-Fi yang sama: lihat IP laptop (`ipconfig` di Windows), lalu buka `http://IP-LAPTOP:3000` di HP. Pesan dari HP, terima di laptop sebagai toko.

### Mode pengembangan (hot reload)
Buka dua terminal:
```bash
npm run server   # terminal 1: API di port 3000
npm run dev      # terminal 2: aplikasi di http://localhost:5173
```

## Pasang sebagai aplikasi di HP (PWA)
Setelah dideploy (alamat **https**), buka link-nya di HP:
- **Android (Chrome):** menu ⋮ → **Tambahkan ke layar utama / Instal aplikasi**.
- **iPhone (Safari):** tombol Bagikan → **Tambahkan ke Layar Utama**.

SELAGI lalu terbuka layar penuh dengan ikon sendiri, seperti aplikasi biasa. Tombol **Kamera** untuk foto produk dan pindai QR langsung membuka kamera HP.

## Akun demo
| Peran | Email | Kata sandi |
|---|---|---|
| Pembeli | ringga@selagi.id | selagi123 |
| Mitra toko | sinarmart@selagi.id | mitra123 |
| Pembeli kedua | dimas@selagi.id | selagi123 |

Di halaman masuk ada tombol kecil **Gunakan akun demo**. Akun baru juga bisa dibuat lewat halaman Daftar (pembeli maupun toko).

Data demo bisa dipulihkan dari **Toko → Atur ulang data demo** atau **Profile → Tentang SELAGI**.

## Deploy

### Pilihan A — Render (disarankan, real-time antar perangkat)
1. Upload folder ini ke repositori GitHub.
2. Di render.com: **New → Blueprint** (memakai `render.yaml`) atau **New → Web Service** dengan:
   - Build command: `npm install && npm run build`
   - Start command: `npm run serve`
3. Selesai. Link `https://nama-app.onrender.com` bisa dibuka dari perangkat mana pun.

Catatan paket gratis Render: server tidur setelah ±15 menit tanpa pengunjung, jadi buka link ±1 menit sebelum presentasi. Saat server mulai ulang, data kembali ke data contoh (tanggal kedaluwarsa otomatis segar).

Railway atau VPS juga bisa: cukup `npm install && npm run build && npm start` (port dibaca dari variabel `PORT`).

### Pilihan B — Vercel / Netlify (statis)
Import repositori, framework **Vite**, output `dist` (sudah diatur di `vercel.json`). Semua fitur jalan, tetapi data tersimpan **di perangkat masing-masing** (tidak sinkron antar perangkat).

Ingin frontend di Vercel tetapi data sinkron? Deploy `server.js` di Render, lalu isi environment variable Vercel `VITE_API_URL=https://nama-app.onrender.com` dan build ulang.

## Data contoh
- 6 toko di Malang, 50 produk, 4 paket hemat, riwayat transaksi 30 hari, dan pesanan aktif untuk demo.
- Tanggal kedaluwarsa dihitung relatif dari hari data dibuat. Sebelum presentasi, jalankan **Atur ulang data demo** supaya tanggalnya segar.

## Struktur
```
server.js          server Node tanpa dependensi: sajikan dist/ + API data + real-time (SSE)
src/app.jsx        kerangka aplikasi, navigasi, login/daftar, onboarding
src/konsumen.jsx   layar pembeli
src/mitra.jsx      layar mitra toko
src/smart.js       logika Smart Inventory, diskon bertingkat, slot pickup, dampak
src/actions.js     alur bisnis: pesanan, pembayaran, stok, listing, bundle
src/store.js       lapisan data (mode sinkron server / mode lokal)
src/seed.js        data contoh
src/style.css      tampilan
```

## Catatan
- Pembayaran adalah **simulasi**; tidak ada uang yang ditarik. Versi produksi memakai payment gateway berizin BI.
- Kata sandi disimpan sebagai hash SHA-256, tetapi ini aplikasi demo kompetisi: jangan pakai kata sandi yang sama dengan akun pribadi.
