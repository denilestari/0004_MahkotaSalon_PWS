const {
    isId,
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


const jumlahValid = value => isId(value) && Number(value) <= 20;

// POST pemesanan langsung: layanan dan jadwal wajib, jumlah default 1.
const createPemesananValidation = (req, res, next) => {
    const body = req.body ?? {};
    if (typeof body !== 'object' || Array.isArray(body))
        return res.status(400).json({message:'Format data tidak valid'});
    if (!isId(body.id_jadwal) || !isId(body.id_layanan) ||
        !jumlahValid(body.jumlah ?? 1))
        return res.status(400).json({message:'ID layanan, ID jadwal, dan jumlah 1–20 harus valid'});
    body.id_jadwal = Number(body.id_jadwal);
    body.id_layanan = Number(body.id_layanan);
    body.jumlah = Number(body.jumlah ?? 1);
    req.body=body;
    return pemesananValidation(req,res,next);
};

const cariPemesananValidation = (req,res,next) => {
    const search = req.query.search;
    if (search !== undefined && (typeof search !== 'string' || search.length>100))
        return res.status(400).json({message:'Pencarian tidak valid'});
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
        catatan === undefined && body.jumlah === undefined
    ) {
        return res.status(400).json({
            message: 'Tidak ada data yang diubah'
        });
    }

    if (body.id_detail !== undefined && (body.jumlah === undefined || !isId(body.id_detail)))
        return res.status(400).json({message:'ID detail memerlukan jumlah yang valid'});
    if (body.jumlah !== undefined) {
        if (!jumlahValid(body.jumlah) || id_layanan !== undefined)
            return res.status(400).json({message:'Jumlah harus 1–20 dan diubah terpisah dari daftar layanan'});
        body.jumlah = Number(body.jumlah);
        if (body.id_detail !== undefined) body.id_detail = Number(body.id_detail);
    }

    if (
        id_jadwal !== undefined &&
        !isId(id_jadwal)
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

        if (!id_layanan.every(isId)) {
            return res.status(400).json({
                message: 'ID layanan tidak valid'
            });
        }

        body.id_layanan = id_layanan.map(
            id => Number(id)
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
        body.id_jadwal = Number(body.id_jadwal);
    }

    return pemesananValidation(req, res, next);
};

const idPemesananValidation = (req, res, next) => {
    if (!isId(req.params.id)) {
        return res.status(400).json({
            message: 'ID pemesanan tidak valid'
        });
    }

    req.params.id = Number(req.params.id);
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
    createPemesananValidation,
    cariPemesananValidation,
    editPemesananValidation,
    idPemesananValidation,
    kodePemesananValidation
};