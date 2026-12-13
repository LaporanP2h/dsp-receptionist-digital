DSP RECEPTIONIST DIGITAL — ENTERPRISE V7

Paket ini menggabungkan UI/UX dashboard enterprise yang disetujui dengan alur registrasi dan checkout Apps Script dari proyek yang sudah ada.

FITUR FRONTEND
- Dashboard dengan KPI harian/bulanan, ringkasan departemen/lokasi, pengunjung aktif, aktivitas terbaru.
- Registrasi tamu dan checkout dengan alur postMessage melalui iframe.
- Monitoring, riwayat dengan filter, export CSV, master departemen.
- Responsif desktop dan HP, desain pink-lilac glassmorphism.
- Logo DSP resmi.
- Dropdown departemen mengikuti form DSP Request Konsumsi V18:
  GA, HR, SHE, LOGISTIK, OPERATIONAL, MOBILE PLANT, FIXED PLANT, POWER PLANT,
  INFRA PROJECT.

PENTING — BACKEND
Frontend menggunakan config.js dan URL/token yang sudah ada. Namun dashboard enterprise memerlukan action `dashboard` baru di Code.gs.
1. Backup Code.gs aktif terlebih dahulu.
2. Tempel Code.gs dari paket ini ke Apps Script project DSP Receptionist yang sama.
3. Pastikan Script Properties DSP_SPREADSHEET_ID dan DSP_ACCESS_TOKEN tetap sama dengan deployment sebelumnya.
4. Jangan jalankan setup() jika spreadsheet yang sekarang sudah berisi data. Fungsi setup() hanya untuk database baru; jika ingin sinkron master departemen, daftar dropdown sudah disediakan pada frontend dan validasi backend.
5. Deploy > Manage deployments > Edit deployment > pilih New version > Deploy.
6. Setelah deployment selesai, gunakan URL /exec yang sama pada config.js. Jika URL berubah, perbarui config.js.
7. Upload isi folder paket ini ke root repository GitHub yang sama, lalu deploy Vercel.

DATA DAN PRIVASI
- Dashboard mengambil data nyata dari DATABASE TAMU.
- Tidak ada data contoh hardcoded pada KPI.
- Export CSV hanya mengunduh data yang diterima dari backend.
- Foto tamu belum termasuk pada versi ini.
- Token browser masih terlihat pada source frontend; batasi akses situs dan jangan gunakan untuk data sensitif tanpa autentikasi server-side.

CATATAN DEPARTEMEN
Nilai departemen yang dikirim ke database menggunakan ID form yang sama seperti master Request Konsumsi, tanpa sub-departemen RIWANG, TABRU, dan LORI.
