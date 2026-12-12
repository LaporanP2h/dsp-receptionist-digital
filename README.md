# DSP RECEPTIONIST DIGITAL — V5 FULL REPLACEMENT

Paket lengkap website statis untuk mengganti isi repository GitHub yang terhubung ke Vercel.

## Isi website
- `index.html` — halaman aplikasi
- `style.css` — tampilan pink `#FDE3F1`, kucing warna-warni, dan animasi kelopak bunga
- `app.js` — interaksi form, status simpan, dan pembaruan dashboard
- `config.js` — koneksi Google Apps Script yang sudah disetel
- `sw.js` — service worker dengan cache versi baru
- `manifest.webmanifest`, `dsp-icon.svg`, `floral-cats-background.png` — aset PWA dan background

## Cara mengganti SEMUA file website di GitHub
1. Ekstrak ZIP ini di komputer.
2. Buka repository `LaporanP2h/dsp-receptionist-digital` pada branch `main`.
3. Hapus file website lama di root repository (jangan hapus repository).
4. Unggah semua file website dari folder hasil ekstrak ini langsung ke root repository, bukan folder `dsp-receptionist-v1`.
5. Commit changes. Vercel akan menjalankan deployment otomatis.
6. Setelah deployment selesai, buka website dan lakukan hard refresh (`Ctrl + F5`) atau buka tab Incognito agar cache lama tidak dipakai.

## Google Apps Script dan Spreadsheet
`Code.gs` disertakan di folder `REFERENCE_APPS_SCRIPT` hanya sebagai salinan referensi. **Jangan mengganti atau deploy ulang Apps Script hanya untuk memperbarui tampilan website.** Deployment Apps Script yang sudah terhubung ke Spreadsheet tetap digunakan.

## Catatan pengujian
Gunakan data pengunjung percobaan terlebih dahulu. Pastikan data masuk ke tab `DATABASE TAMU`, lalu periksa angka dashboard. Jika dashboard masih 0, periksa izin Web App Apps Script dan format tanggal/status pada sheet.

## Keamanan
`config.js` berisi URL Web App dan token akses yang dipakai browser. Token sisi klien dapat dilihat oleh pengguna teknis. Untuk penggunaan operasional, batasi akses situs dan pertimbangkan autentikasi server-side serta kebijakan retensi data pengunjung.
