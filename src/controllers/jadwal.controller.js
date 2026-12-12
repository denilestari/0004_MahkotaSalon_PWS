const jadwalService = require('../services/jadwal.service');

const jadwalController = {

    async getAll(req, res) {
        try {
            const { tanggal } = req.query;

            const result = await jadwalService.getAll(
                tanggal
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            if (['22007', '22008'].includes(error.code)) {
                return res.status(400).json({
                    message: 'Tanggal tidak valid'
                });
            }

            return res.status(500).json({
                message: 'Gagal mengambil data jadwal'
            });
        }
    },

    async getById(req, res) {
        try {
            const result = await jadwalService.getById(
                req.params.id
            );

            return res.status(200).json(result);

        } catch (error) {
            if (error.code === '22P02') {
                return res.status(400).json({
                    message: 'ID jadwal tidak valid'
                });
            }

            if (error.message === 'Jadwal tidak ditemukan') {
                return res.status(404).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Gagal mengambil detail jadwal'
            });
        }
    }
};

module.exports = jadwalController;