# DSP Receptionist V9 Connected — Hybrid Online/Offline

Paket ini menghubungkan frontend DSP Receptionist ke Web App Apps Script yang telah diuji.

## Isi paket
- `index.html` — antarmuka aplikasi.
- `style.css` — desain Pink Lilac glassmorphism, responsif PC/HP, dan tema.
- `app.js` — dashboard, registrasi, checkout, monitoring, riwayat tanggal, laporan, antrean offline.
- `config.js` — URL Web App yang diberikan pengguna.
- `Code.gs` — backend Apps Script yang cocok dengan frontend ini.
- `sw.js` dan `manifest.webmanifest` — PWA shell/offline.
- Logo DSP dan ikon aplikasi.

## PENTING: update Apps Script terlebih dahulu
Frontend menggunakan API `dashboard` dan `history` untuk membaca data. Registrasi/checkout dikirim melalui POST form ke iframe tersembunyi. Karena itu, `Code.gs` perlu versi yang ada di paket ini agar respons POST mengirim konfirmasi `postMessage`.

1. Buka Google Sheets `DSP RECEPTIONIST DIGITAL`.
2. Ekstensi → Apps Script.
3. Backup kode lama jika diperlukan, lalu ganti isi `Code.gs` dengan `Code.gs` dari paket ini.
4. Simpan.
5. Deploy → Manage deployments.
6. Edit deployment Web App yang URL-nya sudah diuji, pilih **New version**, Execute as **Me**, Who has access **Anyone**.
7. Deploy. Gunakan URL `/exec` yang sama dari deployment yang diedit. Jangan membuat deployment baru kecuali memang ingin URL baru.
8. Tes `.../exec?action=ping`, `.../exec?action=dashboard`, dan `.../exec?action=history`.

Backend mencari tab berdasarkan header A1, B1, dan Q1 pada struktur A:Q. Backend tidak membuat spreadsheet, tidak menghapus data, dan tidak mengubah header.

## Upload frontend ke GitHub / Vercel
1. Upload semua file frontend dalam paket ini ke root repository: `index.html`, `style.css`, `app.js`, `config.js`, `sw.js`, `manifest.webmanifest`, `dsp-icon.svg`, `logo-dsp.png`, `dsp-symbol.png`.
2. `Code.gs` hanya untuk Apps Script; tidak perlu di-host sebagai file web.
3. Deploy repository ke Vercel sebagai static site.
4. Buka URL Vercel dan tes dashboard, registrasi, checkout, monitoring, dan riwayat.

## Mode offline
PWA meng-cache shell aplikasi. Registrasi/checkout saat offline disimpan dalam IndexedDB pada perangkat yang digunakan, lalu dicoba sinkronisasi saat koneksi kembali. Data offline tidak terlihat pada perangkat lain sampai berhasil dikirim. Untuk menghindari transaksi ganda, backend memakai ID kunjungan unik dan menganggap checkout berulang sebagai sudah selesai.

## Catatan operasional
- Tes koneksi baca database sudah berhasil pada deployment sebelumnya (11 baris saat tes).
- Setelah mengganti `Code.gs`, deploy versi baru diperlukan agar perubahan POST berlaku.
- Uji satu registrasi percobaan dan satu checkout percobaan terlebih dahulu sebelum digunakan operasional.
- Jangan menjalankan fungsi setup atau menghapus tab/database lama.
