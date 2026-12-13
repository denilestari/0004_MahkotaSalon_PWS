const keranjangService =
    require('../services/keranjang.service');

function handleError(res, error, message) {
    if ([400, 404, 409].includes(error.status)) {
        return res.status(error.status).json({
            message: error.message
        });
    }

    if (error.code === '22P02') {
        return res.status(400).json({
            message: 'Format ID tidak valid'
        });
    }

    console.error(error.message);

    return res.status(500).json({ message });
}

const keranjangController = {

    async getAll(req, res) {
        try {
            const result =
                await keranjangService.getAll(
                    req.user.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal mengambil data keranjang'
            );
        }
    },

    async add(req, res) {
        try {
            const {
                id_layanan,
                id_jadwal
            } = req.body;

            const result =
                await keranjangService.add(
                    req.user.id,
                    id_layanan,
                    id_jadwal
                );

            return res.status(201).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal menambahkan layanan'
            );
        }
    },

    async remove(req, res) {
        try {
            const result =
                await keranjangService.remove(
                    req.user.id,
                    req.params.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal menghapus layanan'
            );
        }
    },

    async clear(req, res) {
        try {
            const result =
                await keranjangService.clear(
                    req.user.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal mengosongkan keranjang'
            );
        }
    }
};

module.exports = keranjangController;