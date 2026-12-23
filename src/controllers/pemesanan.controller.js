const pemesananService =
    require('../services/pemesanan.service');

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

    if (error.code === '23505') {
        return res.status(409).json({
            message: 'Terjadi konflik data. Silakan coba kembali'
        });
    }

    console.error(error.message);

    return res.status(500).json({ message });
}

const pemesananController = {

    async create(req, res) {
        try {
            const result =
                await pemesananService.create(
                    req.user.id,
                    req.body
                );

            return res.status(201).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal membuat pemesanan'
            );
        }
    },

    async getAll(req, res) {
        try {
            const result =
                await pemesananService.getAll(
                    req.user.id, req.query.search
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal mengambil riwayat pemesanan'
            );
        }
    },

    async getById(req, res) {
        try {
            const result =
                await pemesananService.getById(
                    req.user.id,
                    req.params.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal mengambil detail pemesanan'
            );
        }
    },

    async getByKode(req, res) {
        try {
            const result =
                await pemesananService.getByKode(
                    req.user.id,
                    req.params.kode
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal mengambil status pemesanan'
            );
        }
    },

    async update(req, res) {
        try {
            const result =
                await pemesananService.update(
                    req.user.id,
                    req.params.id,
                    req.body
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal mengubah pemesanan'
            );
        }
    },

    async remove(req,res) {
        try {
            return res.json(await pemesananService.remove(req.user.id,req.params.id));
        } catch(error) {
            return handleError(res,error,'Gagal menghapus pemesanan');
        }
    },

    async cancel(req, res) {
        try {
            const result =
                await pemesananService.cancel(
                    req.user.id,
                    req.params.id
                );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(
                res,
                error,
                'Gagal membatalkan pemesanan'
            );
        }
    }
};

module.exports = pemesananController;