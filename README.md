# DSP Receptionist V10 — GitHub Ready

Paket frontend untuk diunggah langsung ke root repository GitHub yang terhubung ke Vercel.

## Isi paket
- `index.html` — antarmuka Receptionist.
- `style.css` — desain responsif.
- `app.js` — dashboard, registrasi, checkout, monitoring, riwayat, antrean lokal.
- `config.js` — URL Apps Script tetap yang diberikan pengguna.
- `sw.js`, `manifest.webmanifest`, ikon dan logo — dukungan PWA.

## Cara pasang
1. Ekstrak ZIP ini.
2. Upload **seluruh isi folder ini** ke root repository GitHub (bukan folder pembungkus). Timpa file frontend lama.
3. Jangan upload `Code.gs` ke root GitHub. `Code.gs` tetap berada di project Apps Script yang sudah pengguna pasang.
4. Tunggu Vercel selesai deploy. Buka website dan tekan `Ctrl + Shift + R`.

## Backend
Frontend menunjuk ke URL Web App Apps Script yang sudah ditentukan di `config.js`. Jangan membuat deployment atau project Apps Script baru. Backend aktif harus menyediakan `doGet` untuk `ping`, `dashboard`, `history`, `monitoring` dan `doPost` untuk `register` serta `checkout`, serta mengembalikan konfirmasi iframe menggunakan `postMessage` dengan `source: "DSP_RECEPTIONIST"`.

## Data antrean
Jangan hapus data browser/IndexedDB pada perangkat Receptionist. Antrean lokal akan tetap tersimpan di perangkat dan dapat disinkronkan setelah backend memberi konfirmasi. Jangan mengirim ulang transaksi secara manual sebelum memeriksa apakah transaksi tersebut sudah ada di Spreadsheet.


## Perubahan terbatas
- Nama receptionist pada form check-in dan check-out menjadi dropdown: Suci Setyowati dan Noor Annisa.
- Field nomor kendaraan dihapus dari form check-in; payload baru tidak lagi mengirim field kendaraan.
- Bagian lain, konfigurasi backend, database, dan alur aplikasi dipertahankan.
