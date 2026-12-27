REST API MahkotaSalon + Swagger

Gdoc : https://drive.google.com/drive/folders/1p7ZNyMMYq5C__ogVic1pbV50OPgbhO3s?usp=sharing

Repository GitHub : https://github.com/denilestari/0004_MahkotaSalon_PWS

Deployment Vercel : https://0004-mahkota-salon-pws.vercel.app



Project pemesanan layanan salon berbasis Node.js, Express.js, Sequelize, dan PostgreSQL (Supabase), dengan autentikasi JWT, pengelolaan pemesanan (CRUDS), API Key, serta chatbot berbasis OpenRouter. Sistem memiliki satu role, yaitu pelanggan. Pemesanan dibuat langsung berdasarkan layanan, jumlah, dan jadwal yang dipilih.
Menjalankan di lokal
1. Ekstrak ZIP dan buka folder 0004_MahkotaSalon_PWS di VS Code.
2. Jalankan npm ci (atau npm install).
3. Salin .env.example menjadi .env, lalu isi konfigurasi koneksi database dan JWT. Gunakan .env milik sendiri jika project sebelumnya sudah terhubung ke Supabase.
4. Pastikan database Supabase sudah memiliki tujuh tabel yang sesuai dengan model project, serta data awal layanan dan jadwal yang dapat dipesan.
5. Jalankan npm start (atau node server.js).
6. Buka http://localhost:3000/api-docs. JSON OpenAPI tersedia di http://localhost:3000/openapi.json.
Contoh konfigurasi .env untuk koneksi Supabase dan chatbot:
PORT=3000
NODE_ENV=development

DATABASE_URL=
DB_SSL=true
DB_POOL_MAX=2

ACCESS_TOKEN_SECRET=
REFRESH_TOKEN_SECRET=

OPENROUTER_API_KEY=
OPENROUTER_MODEL=openrouter/free
DATA_API_BASE_URL=http://127.0.0.1:3000
Isi DATABASE_URL dengan connection string Supabase, buat dua JWT secret yang berbeda dan kuat, serta masukkan API Key OpenRouter milik sendiri jika ingin menggunakan chatbot. Jika menggunakan sertifikat CA, tambahkan DB_SSL_CA. Variabel chatbot dapat ditambahkan secara manual karena belum tercantum lengkap dalam .env.example.
Pengujian melalui Swagger UI
1. Buka GET /api/health, klik Try it out dan Execute. Pastikan respons HTTP 200 menunjukkan database: Terhubung.
2. Buka POST /api/register, isi nama lengkap, username (opsional), email, password, dan nomor telepon (opsional), lalu klik Execute. Gunakan email dan username yang belum terdaftar.
3. Buka POST /api/login, isi email dan password yang sama, lalu simpan nilai access_token dan refresh_token dari respons.
4. Klik Authorize, masukkan nilai access_token pada bagian bearerAuth (tanpa awalan Bearer ), klik Authorize, lalu Close.
5. Buka GET /api/layanan dan GET /api/jadwal. Catat ID layanan dan ID jadwal yang tersedia serta belum lewat.
6. Buat pesanan melalui POST /api/pemesanan. Contoh:
{
  "id_layanan": 1,
  "id_jadwal": 1,
  "jumlah": 2
}
Ganti ID sesuai data yang tersedia pada database. Jumlah layanan harus antara 1–20. Sistem menghitung total harga berdasarkan harga satuan dan jumlah layanan.
7. Catat id_pemesanan dan kode_pemesanan dari respons. Uji GET /api/pemesanan untuk melihat daftar pesanan dan parameter search untuk pencarian, serta GET /api/pemesanan/{id} untuk melihat detail.
8. Ubah jumlah layanan melalui PUT /api/pemesanan/{id}. Gunakan ID pesanan yang baru dibuat dan contoh request berikut:
{
  "jumlah": 3
}
9. Uji GET /api/status/{kode} menggunakan kode pemesanan asli dari respons pembuatan pesanan, kemudian GET /api/riwayat untuk melihat riwayat.
10. Uji DELETE /api/pemesanan/{id} setelah pengujian baca, ubah, status, dan riwayat selesai. Pesanan berstatus Menunggu dapat dihapus permanen dan kuota jadwal dikembalikan. Pesanan yang telah dihapus tidak akan ditemukan kembali.
11. Buat API Key melalui POST /api/keys, dengan contoh:
{
  "nama": "Demo MahkotaSalon"
}
12. Salin nilai lengkap data.api_key dari respons (berawalan mks_). Klik Authorize, masukkan key tersebut pada bagian salonApiKey, lalu klik Authorize dan Close. API Key berbeda dari access token JWT dan hanya ditampilkan secara lengkap saat dibuat. Catat juga data.id_key.
13. Uji GET /api/v1/layanan dan GET /api/v1/jadwal untuk mengakses data salon dengan API Key aktif. Gunakan GET /api/keys untuk melihat daftar key.
14. Uji POST /api/chatbot menggunakan access token dan API Key milik akun yang sama. Contoh:
{
  "pertanyaan": "Apa saja layanan dan harga yang tersedia di MahkotaSalon?"
}
15. Setelah pengujian Data API dan chatbot selesai, cabut API Key melalui DELETE /api/keys/{id} menggunakan id_key yang dicatat. Penggunaan key yang sudah dicabut akan ditolak dengan HTTP 401.
16. Jika diperlukan, gunakan POST /api/refresh untuk memperbarui access token. Masukkan refresh token yang masih berlaku dan gunakan token terbaru untuk pengujian berikutnya.
17. Akhiri sesi melalui POST /api/logout menggunakan nilai refresh token yang berlaku, lalu keluarkan otorisasi pada Swagger.
Deployment Vercel
Gunakan project Vercel yang sudah ada, commit dan push perubahan ke GitHub, lalu redeploy. Pastikan Environment Variables pada Vercel sesuai konfigurasi backend:
- DATABASE_URL: connection string PostgreSQL dari Supabase.
- ACCESS_TOKEN_SECRET dan REFRESH_TOKEN_SECRET: secret JWT.
- DB_SSL: true; tambahkan DB_SSL_CA jika koneksi memerlukan sertifikat CA.
- OPENROUTER_API_KEY: API Key OpenRouter untuk chatbot (simpan sebagai Secret).
- OPENROUTER_MODEL: model OpenRouter yang digunakan (opsional; default openrouter/free).
- DATA_API_BASE_URL: https://0004-mahkota-salon-pws.vercel.app (origin HTTPS, tanpa path /api).
Express app diekspor melalui module.exports = app pada index.js untuk Vercel, sedangkan server.js digunakan untuk menjalankan server lokal. Swagger memakai server relatif / sehingga request mengikuti domain yang sedang dibuka. Aset Swagger UI versi 5.36.0 dimuat dari jsDelivr, sehingga browser membutuhkan akses internet/CDN.
- Repository GitHub: 0004_MahkotaSalon_PWS
- Portal pelanggan: MahkotaSalon
- Dokumentasi Swagger: API Docs
- JSON OpenAPI: openapi.json
- Pemeriksaan database: Health Check
Jika menggunakan deployment Vercel, tidak perlu menjalankan npm start di komputer lokal.
Requirement
- src/docs/openapi.json: OpenAPI 3.0.3 dengan 23 operasi, schema, request, response, parameter, status code, JWT bearer security, dan autentikasi API Key.
- src/docs/swagger.js: menyajikan Swagger UI dan JSON OpenAPI melalui route Express serta mengatur urutan endpoint pengujian.
- src/index.js: konfigurasi Express, portal pelanggan, health check, dokumentasi, route REST API, dan error handling.
- index.js dan server.js: ekspor Express app untuk deployment dan listener server lokal.
- src/config/database.js: konfigurasi koneksi PostgreSQL menggunakan Sequelize dan pg.
- src/models/index.js: tujuh entitas database (users, layanan, jadwal, pemesanan, detail_pemesanan, refresh_tokens, dan api_keys), dengan ID INTEGER dan relasi antartabel.
- src/controllers/, src/routes/, src/middlewares/, src/services/, dan src/validations/: pengelolaan REST API, autentikasi, validasi input, dan business logic.
- public/: portal pelanggan, katalog layanan, jadwal, dan akses chatbot.
- .env.example: template konfigurasi database dan JWT tanpa credential asli.
- tests/: pengujian otomatis Swagger, validasi ID, transaksi pemesanan, dan chatbot/Data API.
- package.json: menyediakan perintah npm start, npm run dev, dan npm test.
Batas pengujian
Jalankan pengujian otomatis dengan:
npm test
Test suite mencakup akses Swagger UI dan JSON OpenAPI, jumlah 23 operasi, tujuh model database, JWT tanpa token (401), validasi login kosong (400), penolakan role yang tidak sesuai (403), autentikasi API Key, validasi ID INTEGER, serta simulasi create, update, delete, pengembalian kuota, pencarian pemesanan, dan alur chatbot menggunakan mock.

Pengujian otomatis tersebut tidak membuktikan koneksi ke database Supabase sebenarnya, keberhasilan login dengan akun nyata, render Swagger dari CDN, respons aktual OpenRouter, atau deployment Vercel. Lakukan pengujian langsung melalui Swagger pada domain deployment untuk memverifikasi seluruh alur.

Jangan mengunggah file .env, password database, JWT secret, access token, refresh token, atau API Key asli ke GitHub. File .env dan folder node_modules diabaikan melalui .gitignore.
