# DSP Receptionist V9 — Hybrid Online & Offline

PWA receptionist untuk PT Dua Samudera Perkasa. Paket ini dibangun dari DSP Receptionist Enterprise V8 dan mempertahankan koneksi konfigurasi Apps Script yang sudah ada.

## Fitur V9
- Dashboard statistik kunjungan, grafik harian, grafik bulanan, sebaran lokasi, tamu aktif, dan aktivitas terbaru.
- Monitoring menampilkan seluruh tamu dengan status `MASIH DI LOKASI`.
- Riwayat kunjungan dengan pemilih tanggal, pencarian, filter departemen/status, dan ekspor CSV.
- Laporan ringkas untuk Supervisor GA.
- Pengaturan tema Pink Lilac, Ocean Blue, Sage Green, Soft Cream, Midnight; ukuran font; warna tulisan.
- PWA shell cache dan antrean transaksi offline berbasis IndexedDB.
- Sinkronisasi antrean saat koneksi internet kembali.
- Pencegahan check-in ganda berdasarkan ID kunjungan pada backend.

## Struktur spreadsheet yang digunakan
Tab `DATABASE TAMU`, kolom A:Q sesuai struktur database yang sudah ada. Kode V9 memakai `getDisplayValues()` agar tanggal dan jam yang diformat di Google Sheets dibaca konsisten.

Kolom yang digunakan:
A ID KUNJUNGAN, B TANGGAL, C JAM MASUK, D NAMA PENGUNJUNG, E INSTANSI / PERUSAHAAN, F NOMOR HP, G NOMOR IDENTITAS, H LOKASI KUNJUNGAN, I DEPARTEMEN TUJUAN, J KARYAWAN YANG DIKUNJUNGI, K NOMOR KENDARAAN, L KEPERLUAN KUNJUNGAN, M JUMLAH PENGUNJUNG, N RECEPTIONIST MASUK, O JAM KELUAR, P RECEPTIONIST KELUAR, Q STATUS.

## Deployment aman
1. Buat salinan cadangan Apps Script dan spreadsheet sebelum perubahan.
2. Buka project Apps Script yang saat ini dipakai oleh aplikasi.
3. Ganti isi file server `Code.gs` dengan file `Code.gs` dari paket ini.
4. Jangan jalankan fungsi `setup()` dan jangan menghapus/mengganti tab spreadsheet.
5. Pastikan Script Properties lama `DSP_SPREADSHEET_ID` dan `DSP_ACCESS_TOKEN` tetap ada.
6. Deploy > Manage deployments > Edit deployment Web App > pilih New version > Deploy.
7. Upload isi ZIP V9 ke project GitHub/Vercel yang sama. Jangan mengubah `config.js` jika endpoint lama masih digunakan.
8. Buka aplikasi dan uji online: registrasi, cek baris baru di sheet, checkout, monitoring, riwayat tanggal, dan grafik.
9. Uji offline setelah aplikasi berhasil dibuka online: matikan internet, buat satu transaksi uji, nyalakan internet, tunggu antrean tersinkronisasi dan periksa spreadsheet.

## Catatan penting mode offline
- Antrean offline disimpan pada IndexedDB browser/perangkat yang melakukan transaksi.
- Transaksi offline belum terlihat oleh perangkat Supervisor lain sampai berhasil tersinkronisasi.
- Tutup browser tidak menghapus antrean IndexedDB, tetapi menghapus data situs/browser dapat menghapus antrean yang belum tersinkronisasi.
- Uji offline sungguhan tetap wajib dilakukan setelah deployment; mode offline bukan pengganti server.
- Untuk checkout offline, pastikan urutan transaksi check-in dan checkout dikirim kembali sesuai antrean.

## Catatan keamanan
Konfigurasi V8 menggunakan access token di sisi browser. Token yang dikirim ke browser dapat dilihat pengguna teknis. Untuk produksi dengan akses luas, pindahkan autentikasi ke mekanisme server-side yang tidak mengekspos token, lalu rotasi token lama. Paket ini mempertahankan konfigurasi lama agar integrasi yang sudah berjalan tidak terputus saat pengujian.

## Batasan data analitik
Database saat ini tidak memiliki kolom kategori tamu tersendiri. Karena itu V9 tidak membuat kategori tamu Vendor/Internal/Pemerintah secara spekulatif. Grafik menggunakan kolom tanggal, lokasi, departemen, dan status yang benar-benar tersedia.
