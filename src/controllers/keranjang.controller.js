const keranjangService = require('../services/keranjang.service');

const keranjangController = {

    async getAll(req, res) {
        try {
            const result = await keranjangService.getAll(
                req.user.id
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            return res.status(500).json({
                message: 'Gagal mengambil data keranjang'
            });
        }
    },

    async add(req, res) {
        try {
            const { id_layanan } = req.body;

            if (!id_layanan) {
                return res.status(400).json({
                    message: 'ID layanan wajib diisi'
                });
            }

            const result = await keranjangService.add(
                req.user.id,
                id_layanan
            );

            return res.status(201).json(result);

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

            if (error.message === 'Layanan sudah ada di keranjang') {
                return res.status(409).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Gagal menambahkan layanan'
            });
        }
    },

    async remove(req, res) {
        try {
            const result = await keranjangService.remove(
                req.user.id,
                req.params.id
            );

            return res.status(200).json(result);

        } catch (error) {
            if (error.code === '22P02') {
                return res.status(400).json({
                    message: 'ID keranjang tidak valid'
                });
            }

            if (error.message === 'Item tidak ditemukan') {
                return res.status(404).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Gagal menghapus layanan'
            });
        }
    },

    async clear(req, res) {
        try {
            const result = await keranjangService.clear(
                req.user.id
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            return res.status(500).json({
                message: 'Gagal mengosongkan keranjang'
            });
        }
    }
};

module.exports = keranjangController;