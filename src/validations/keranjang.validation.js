const { isUUID } = require('./validation');

const tambahKeranjangValidation = (req, res, next) => {
    const { id_layanan, id_jadwal } = req.body || {};

    if (!id_layanan) {
        return res.status(400).json({
            message: 'Layanan wajib dipilih'
        });
    }

    if (!isUUID(id_layanan)) {
        return res.status(400).json({
            message: 'ID layanan tidak valid'
        });
    }

    if (!id_jadwal) {
        return res.status(400).json({
            message: 'Tanggal dan jam wajib dipilih'
        });
    }

    if (!isUUID(id_jadwal)) {
        return res.status(400).json({
            message: 'ID jadwal tidak valid'
        });
    }

    next();
};

const keranjangIdValidation = (req, res, next) => {
    const { id } = req.params;

    if (!isUUID(id)) {
        return res.status(400).json({
            message: 'ID keranjang tidak valid'
        });
    }

    next();
};

module.exports = {
    tambahKeranjangValidation,
    keranjangIdValidation
};