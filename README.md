## PROGRESS – Backend Development
Pengembangan backend MahkotaSalon difokuskan pada penyelesaian struktur backend, implementasi API, pengelolaan database, serta pemisahan logika aplikasi ke dalam beberapa layer.

### Progress Development

| No. | Pengembangan | Commit |
|---|---|---|
| 1 | Authentication dan Validation Middlewares | `8d4b457` |
| 2 | API Routes | `a83d8ff` |
| 3 | Validation | `d5f465f` |
| 4 | Database Models | `da23205` |
| 5 | Service Layer | `f08d478` |
| 6 | Backend Server Configuration | `bae97ff` |

### Struktur Backend

```text
src/
├── config/
│   └── database.js
├── controllers/
├── middlewares/
├── models/
├── routes/
├── services/
├── validations/
└── index.js

.env
.env.example
.gitignore
package.json
package-lock.json
server.js
README.md
```

### Hasil Pengembangan

- Membuat konfigurasi koneksi database.
- Mengimplementasikan authentication dan validation middleware.
- Membuat API routes untuk autentikasi, layanan, jadwal, keranjang, dan pemesanan.
- Membuat model untuk pengelolaan data.
- Memisahkan logika bisnis ke dalam service layer.
- Mengonfigurasi backend server.

**Status:** Backend development Week 5 telah diselesaikan dan progres telah diunggah ke GitHub.
