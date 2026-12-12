const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const { pool } = require('./config/database');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
    res.json({
        message: 'MahkotaSalon API berjalan'
    });
});

app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');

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

app.use('/api', routes);

app.use((req, res) => {
    res.status(404).json({
        message: 'Endpoint tidak ditemukan'
    });
});

app.use((error, req, res, next) => {
    console.error(error.message);

    res.status(error.status === 400 ? 400 : 500).json({
        message: error.status === 400
            ? 'Request tidak valid'
            : 'Internal Server Error'
    });
});

module.exports = app;