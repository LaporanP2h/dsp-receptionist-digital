# DSP Receptionist V10 — Online Confirmation Fix

Paket ini mempertahankan UI dan database V9, tetapi menyamakan endpoint frontend dengan Web App URL yang dikirim pengguna.

## Endpoint yang digunakan
`https://script.google.com/macros/s/AKfycbxFyhOMaHla8i8zC8SfbBRJP69Jf5mEDM0Y2ZcB7eQlwlayMdptXV85bQaTZG2PAJJ19Q/exec`

Endpoint tersebut sudah diuji oleh pengguna dan merespons `DSP Receptionist API aktif` untuk `?action=ping`.

## Perubahan penting
- `config.js` menggunakan endpoint di atas.
- `Code.gs` mengirim konfirmasi POST melalui `window.top.postMessage` agar pesan dapat mencapai halaman aplikasi walaupun respons Apps Script berada di iframe bertingkat.
- ID registrasi tetap idempotent: jika ID yang sama sudah masuk, backend mengembalikan status duplicate sebagai sukses, bukan membuat baris ganda.
- Checkout yang sudah selesai juga dikenali, sehingga sinkronisasi ulang antrean tidak menggandakan proses.
- Nama database IndexedDB `DSPReceptionistV9` dan store `queue` tetap dipertahankan. Antrean lokal lama tidak dihapus.
- Cache service worker dinaikkan agar file baru dimuat.

## Cara pasang
1. Backup repository GitHub saat ini.
2. Ekstrak ZIP ini.
3. Upload seluruh isi folder ke root repository GitHub, timpa file lama.
4. Buka Apps Script yang terhubung ke deployment URL di atas. Ganti isi `Code.gs` dengan `Code.gs` dari paket ini, lalu Save.
5. Deploy > Manage deployments > Edit deployment Web App yang URL-nya sama > New version > Execute as Me > Who has access: Anyone > Deploy.
6. Pastikan URL `/exec` tidak berubah. Tes `?action=ping`, `?action=dashboard`, dan `?action=history`.
7. Buka ulang Vercel. Setelah frontend dan backend sama-sama diperbarui, aplikasi akan mencoba sinkronisasi antrean yang tertahan.

## PENTING — antrean lama
Jangan hapus data situs, IndexedDB, atau antrean. Backend memeriksa ID unik sebelum menambahkan registrasi. Bila transaksi lama ternyata sudah tersimpan tetapi konfirmasi sebelumnya gagal, pengiriman ulang ID yang sama akan dikenali sebagai duplicate dan tidak menambah baris kedua.

## Struktur spreadsheet
Backend ini mengharapkan tab database yang memiliki header A:Q dengan A1 `ID KUNJUNGAN`, B1 `TANGGAL`, dan Q1 `STATUS`. Script tidak membuat atau menghapus tab dan tidak mengubah header.

## Pengujian
Sintaks frontend dan Apps Script diperiksa secara statis. Uji akhir tetap dilakukan di deployment aktif: kirim satu registrasi uji, pastikan baris muncul di spreadsheet, kemudian cek dashboard/riwayat. Jangan menguji dengan data tamu nyata sampai konfirmasi ini lolos.
