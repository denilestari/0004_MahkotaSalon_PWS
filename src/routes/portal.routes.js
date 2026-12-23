const express = require('express');
const router = express.Router();

const auth = require('../middlewares/auth.middleware');
const role = require('../middlewares/role.middleware');
const apiKey = require('../middlewares/apikey.middleware');

const keys = require('../services/apikey.service');
const chatbot = require('../services/chatbot.service');
const layanan = require('../services/layanan.service');
const jadwal = require('../services/jadwal.service');

const {
    isId,
    isTanggalValid
} = require('../validations/validation');

const secured = [auth, role('pelanggan')];

const run = fn => async (req, res) => {
    try {
        await fn(req, res);
    } catch (err) {
        const code = [
            400, 401, 403, 404, 409, 429, 502, 503
        ].includes(err.status) ? err.status : 500;

        if (code === 500) {
            console.error(
                'Portal: kegagalan internal',
                err.code || err.name
            );
        }

        res.status(code).json({
            message: code === 500
                ? 'Terjadi kesalahan pada server.'
                : err.message
        });
    }
};

router.use(
    ['/keys', '/chatbot', '/v1'],
    (_req, res, next) => {
        res.set('Cache-Control', 'no-store');
        next();
    }
);

// Membuat API Key
router.post('/keys', ...secured, run(async (req, res) => {
    const nama = req.body?.nama ?? 'Demo MahkotaSalon';

    if (
        typeof nama !== 'string' ||
        !nama.trim() ||
        nama.trim().length > 60
    ) {
        throw chatbot.httpError(
            400,
            'Nama API Key harus 1–60 karakter.'
        );
    }

    const data = await keys.create(
        req.user.id,
        nama.trim()
    );

    res.status(201).json({ data });
}));

// Melihat daftar API Key
router.get('/keys', ...secured, run(async (req, res) => {
    const data = await keys.list(req.user.id);

    res.json({ data });
}));

// Mencabut API Key
router.delete('/keys/:id', ...secured, run(async (req, res) => {
    if (!isId(req.params.id)) {
        throw chatbot.httpError(
            400,
            'ID key tidak valid.'
        );
    }

    await keys.revoke(
        req.user.id,
        Number(req.params.id)
    );

    res.json({
        message: 'API Key dicabut.'
    });
}));

// API data layanan salon
router.get('/v1/layanan', apiKey, run(async (req, res) => {
    const data = await layanan.getAll();

    res.json({
        data: data.map(x => ({
            id_layanan: x.id_layanan,
            nama_layanan: x.nama_layanan,
            deskripsi: x.deskripsi,
            harga: x.harga,
            durasi_menit: x.durasi_menit
        }))
    });
}));

// API data jadwal salon
router.get('/v1/jadwal', apiKey, run(async (req, res) => {
    const tanggal = req.query.tanggal;

    if (
        tanggal !== undefined &&
        !isTanggalValid(tanggal)
    ) {
        throw chatbot.httpError(
            400,
            'Gunakan tanggal YYYY-MM-DD.'
        );
    }

    const data = await jadwal.getAll(tanggal);

    res.json({
        data: data.map(x => ({
            id_jadwal: x.id_jadwal,
            tanggal: x.tanggal,
            jam_mulai: x.jam_mulai,
            jam_selesai: x.jam_selesai,
            kuota: x.kuota,
            tersedia: x.tersedia
        }))
    });
}));

// Chatbot OpenRouter
router.post(
    '/chatbot',
    ...secured,
    apiKey,
    run(async (req, res) => {
        if (
            Number(req.apiKey.id_user) !==
            Number(req.user.id)
        ) {
            throw chatbot.httpError(
                403,
                'API Key harus milik akun yang sedang login.'
            );
        }

        const question = req.body?.pertanyaan;

        if (
            typeof question !== 'string' ||
            !question.trim() ||
            question.trim().length > 500
        ) {
            throw chatbot.httpError(
                400,
                'Pertanyaan wajib berisi 1–500 karakter.'
            );
        }

        if (!process.env.OPENROUTER_API_KEY) {
            throw chatbot.httpError(
                503,
                'OPENROUTER_API_KEY belum diatur.'
            );
        }

        await keys.claimChat(
            req.apiKey.id_key,
            req.user.id
        );

        const result = await chatbot.ask(
            question.trim(),
            req.get('X-API-Key')
        );

        res.json(result);
    })
);

module.exports = router;