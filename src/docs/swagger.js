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
                    SwaggerUIBundle({
                        url: '/openapi.json',
                        dom_id: '#swagger-ui',
                        deepLinking: true,
                        persistAuthorization: false,
                        validatorUrl: null
                    });
                };
            </script>
        </body>
        </html>
    `);
});

module.exports = router;