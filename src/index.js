const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const swagger = require('./docs/swagger');

const { sequelize } = require('./config/database');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({
    extended: true
}));

app.get('/', (req, res) => {
    res.json({
        message: 'MahkotaSalon API berjalan'
    });
});

app.get('/api/health', async (req, res) => {
    try {
        await sequelize.authenticate();

        res.status(200).json({
            status: 'OK',
            message: 'Server MahkotaSalon berjalan',
            database: 'Terhubung'
        });

    } catch (error) {
        res.status(500).json({
            status: 'ERROR',
            database: 'Tidak terhubung'
        });
    }
});

// Dokumentasi Swagger
app.use(swagger);

// REST API
app.use('/api', routes);

// Endpoint tidak ditemukan
app.use((req, res) => {
    res.status(404).json({
        message: 'Endpoint tidak ditemukan'
    });
});

// Error handling
app.use((error, req, res, next) => {
    console.error(error.message);

    res.status(error.status === 400 ? 400 : 500)
        .json({
            message: error.status === 400
                ? 'Request tidak valid'
                : 'Internal Server Error'
        });
});

module.exports = app;