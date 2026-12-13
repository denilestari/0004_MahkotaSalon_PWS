const {
    isUUID,
    isKodePemesanan
} = require('./validation');

const pemesananValidation = (req, res, next) => {
    const body = req.body ?? {};

    if (typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({
            message: 'Format data tidak valid'
        });
    }

    const { catatan } = body;

    if (catatan !== undefined && catatan !== null) {
        if (
            typeof catatan !== 'string' ||
            catatan.length > 500
        ) {
            return res.status(400).json({
                message: 'Catatan maksimal 500 karakter'
            });
        }

        body.catatan = catatan.trim();
    }

    req.body = body;

    next();
};

const editPemesananValidation = (req, res, next) => {
    const body = req.body;

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        return res.status(400).json({
            message: 'Format data tidak valid'
        });
    }

    const {
        id_jadwal,
        id_layanan,
        catatan
    } = body;

    if (
        id_jadwal === undefined &&
        id_layanan === undefined &&
        catatan === undefined
    ) {
        return res.status(400).json({
            message: 'Tidak ada data yang diubah'
        });
    }

    if (
        id_jadwal !== undefined &&
        !isUUID(id_jadwal)
    ) {
        return res.status(400).json({
            message: 'ID jadwal tidak valid'
        });
    }

    if (id_layanan !== undefined) {

        if (
            !Array.isArray(id_layanan) ||
            id_layanan.length === 0 ||
            id_layanan.length > 100
        ) {
            return res.status(400).json({
                message: 'Minimal satu layanan harus dipilih'
            });
        }

        if (!id_layanan.every(isUUID)) {
            return res.status(400).json({
                message: 'ID layanan tidak valid'
            });
        }

        body.id_layanan = id_layanan.map(
            id => id.toLowerCase()
        );

        if (
            new Set(body.id_layanan).size !==
            body.id_layanan.length
        ) {
            return res.status(400).json({
                message: 'Layanan tidak boleh duplikat'
            });
        }
    }

    if (body.id_jadwal !== undefined) {
        body.id_jadwal = body.id_jadwal.toLowerCase();
    }

    return pemesananValidation(req, res, next);
};

const idPemesananValidation = (req, res, next) => {
    if (!isUUID(req.params.id)) {
        return res.status(400).json({
            message: 'ID pemesanan tidak valid'
        });
    }

    next();
};

const kodePemesananValidation = (req, res, next) => {
    if (!isKodePemesanan(req.params.kode)) {
        return res.status(400).json({
            message: 'Kode pemesanan tidak valid'
        });
    }

    next();
};

module.exports = {
    pemesananValidation,
    editPemesananValidation,
    idPemesananValidation,
    kodePemesananValidation
};