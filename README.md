DSP RECEPTIONIST DIGITAL — PAKET WEBSITE SIAP HUBUNG

Koneksi Google Apps Script sudah diisikan ke config.js menggunakan URL Web App yang diberikan pengguna.
Token akses di config.js disiapkan agar sama dengan DSP_ACCESS_TOKEN pada script yang telah dideploy.

PENTING:
- Deployment Apps Script sudah berhasil. Jangan jalankan setup atau deploy ulang hanya untuk menghubungkan website.
- File Code.gs disertakan sebagai salinan referensi proyek. Jangan tempel ulang Code.gs dari paket ini ke Apps Script yang sudah berjalan, karena script aktif pengguna sudah berhasil dideploy dan terhubung ke spreadsheet.

ISI PAKET WEBSITE:
- index.html
- style.css
- app.js
- config.js (URL dan token sudah diisi)
- manifest.webmanifest
- sw.js
- dsp-icon.svg

LANGKAH BERIKUTNYA:
1. Ekstrak ZIP.
2. Unggah seluruh isi folder dsp-receptionist-v1 ke satu hosting website statis (misalnya GitHub Pages atau Vercel). Pastikan semua file berada di folder/root publik yang sama, bukan hanya file ZIP.
3. Buka URL website hasil hosting untuk pengujian.
4. Uji dengan data pengunjung contoh terlebih dahulu dan pastikan baris baru masuk ke tab DATABASE TAMU di Google Spreadsheet.

CATATAN KEAMANAN:
Token yang disimpan di JavaScript sisi browser dapat dilihat oleh pengunjung teknis. Paket ini cocok untuk uji coba terbatas. Sebelum penggunaan operasional, batasi akses website dan pertimbangkan autentikasi server-side serta kebijakan penyimpanan data pengunjung.


PEMBARUAN DESAIN V2 — FULL PINK GLASSMORPHISM:
- Seluruh header, hero, statistik, tab, panel, input, dropdown, notice, tombol, dan toast menggunakan efek frosted glass pink.
- Logika app.js, URL Apps Script, access token, form, dan struktur pengiriman data tidak diubah.
- Service worker cache diperbarui agar browser mengambil CSS desain terbaru.


V4 — SOFT PINK GLASS + LOGO RESMI DSP
- Background pink dusty rose/mauve dibuat lebih lembut.
- Panel, statistik, tombol, dan input memakai kaca transparan dengan blur dan border tipis.
- Logo header dan hero memakai file logo-dsp.png dari paket DSP Request Konsumsi V18.
- Form, app.js, config.js, dan koneksi Apps Script tidak diubah.
- Cache service worker dinaikkan ke V4.


V5 — VISUAL REBUILD:
- Background soft pink dusty rose/mauve dengan glow berlapis, tidak putih menyilaukan.
- Panel, statistik, header, tombol, dan field memakai lapisan frosted glass transparan, blur, highlight, dan shadow yang lebih terasa.
- Layout desktop diperlebar hingga 1280px; mobile tetap responsif.
- Tipografi, statistik, dan input diperbesar agar terbaca di monitor.
- Logo simbol DSP dipotong dari file logo resmi untuk tampil bersih dan proporsional pada header dan hero.
- Integrasi Apps Script, konfigurasi, dan alur form tidak diubah.
