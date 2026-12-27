const express = require('express');
const spec = require('./openapi.json');

const router = express.Router();

const cdn =
    'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0';

router.get('/openapi.json', (req, res) => {
    res.json(spec);
});

router.get('/api-docs', (req, res) => {
    res.type('html').send(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <title>MahkotaSalon - Swagger UI</title>

            <link rel="stylesheet"
                href="${cdn}/swagger-ui.css">
        </head>

        <body>
            <div id="swagger-ui"></div>

            <script src="${cdn}/swagger-ui-bundle.js">
            </script>

            <script>
                window.onload = function() {

                    // Urutan kategori Swagger
                    const urutanTag = [
                        'Health',
                        'Authentication',
                        'Layanan',
                        'Jadwal',
                        'Pemesanan',
                        'API Key',
                        'Data API',
                        'Chatbot',
                        'Cabut API Key'
                    ];

                    // Urutan endpoint pemesanan
                    const urutanPemesanan = [
                        'POST /api/pemesanan',
                        'GET /api/pemesanan',
                        'GET /api/pemesanan/{id}',
                        'PUT /api/pemesanan/{id}',
                        'GET /api/status/{kode}',
                        'GET /api/riwayat',
                        'DELETE /api/pemesanan/{id}'
                    ];

                    function posisiTag(tag) {
                        const posisi = urutanTag.indexOf(tag);

                        return posisi === -1 ? 999 : posisi;
                    }

                    function posisiEndpoint(operation) {
                        const endpoint =
                            operation.get('method').toUpperCase()
                            + ' ' + operation.get('path');

                        const posisi =
                            urutanPemesanan.indexOf(endpoint);

                        return posisi === -1 ? 999 : posisi;
                    }

                    SwaggerUIBundle({
                        url: '/openapi.json',
                        dom_id: '#swagger-ui',
                        deepLinking: true,
                        persistAuthorization: false,
                        validatorUrl: null,

                        tagsSorter: (a, b) =>
                            posisiTag(a) - posisiTag(b),

                        operationsSorter: (a, b) =>
                            posisiEndpoint(a) - posisiEndpoint(b)
                    });
                };
            </script>
        </body>
        </html>
    `);
});

module.exports = router;