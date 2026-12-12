const layananService = require('../services/layanan.service');

const layananController = {

    async getAll(req, res) {
        try {
            const { search } = req.query;

            const result = await layananService.getAll(
                search
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            return res.status(500).json({
                message: 'Gagal mengambil data layanan'
            });
        }
    },

    async getById(req, res) {
        try {
            const result = await layananService.getById(
                req.params.id
            );

            return res.status(200).json(result);

        } catch (error) {
            if (error.code === '22P02') {
                return res.status(400).json({
                    message: 'ID layanan tidak valid'
                });
            }

            if (error.message === 'Layanan tidak ditemukan') {
                return res.status(404).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Gagal mengambil detail layanan'
            });
        }
    }
};

module.exports = layananController;