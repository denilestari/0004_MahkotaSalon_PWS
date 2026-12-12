const pemesananService = require('../services/pemesanan.service');

const pemesananController = {

    async create(req, res) {
        try {
            const result = await pemesananService.create(
                req.user.id,
                req.body
            );

            return res.status(201).json(result);

        } catch (error) {
            const errors = [
                'Jadwal tidak ditemukan atau sudah lewat',
                'Jadwal sudah penuh',
                'Keranjang masih kosong'
            ];

            if (errors.includes(error.message)) {
                return res.status(400).json({
                    message: error.message
                });
            }

            console.error(error.message);

            return res.status(500).json({
                message: 'Gagal membuat pemesanan'
            });
        }
    },

    async getAll(req, res) {
        try {
            const result = await pemesananService.getAll(
                req.user.id
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            return res.status(500).json({
                message: 'Gagal mengambil riwayat pemesanan'
            });
        }
    },

    async getByKode(req, res) {
        try {
            const result = await pemesananService.getByKode(
                req.user.id,
                req.params.kode
            );

            return res.status(200).json(result);

        } catch (error) {
            if (error.message === 'Pemesanan tidak ditemukan') {
                return res.status(404).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Gagal mengambil detail pemesanan'
            });
        }
    },

    async cancel(req, res) {
        try {
            const result = await pemesananService.cancel(
                req.user.id,
                req.params.kode
            );

            return res.status(200).json(result);

        } catch (error) {
            if (error.message === 'Pemesanan tidak ditemukan') {
                return res.status(404).json({
                    message: error.message
                });
            }

            if (error.message === 'Pemesanan tidak dapat dibatalkan') {
                return res.status(409).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Gagal membatalkan pemesanan'
            });
        }
    }
};

module.exports = pemesananController;