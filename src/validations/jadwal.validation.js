const {
    isId,
    isTanggalValid
} = require('./validation');

const jadwalIdValidation = (req, res, next) => {
    const { id } = req.params;

    if (!isId(id)) {
        return res.status(400).json({
            message: 'ID jadwal tidak valid'
        });
    }

    req.params.id = Number(id);
    next();
};

const tanggalValidation = (req, res, next) => {
    const { tanggal } = req.query;

    if (tanggal !== undefined) {
        if (!isTanggalValid(tanggal)) {
            return res.status(400).json({
                message: 'Tanggal tidak valid. Gunakan format YYYY-MM-DD'
            });
        }

        const hariIni = new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Asia/Jakarta',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        if (tanggal < hariIni) {
            return res.status(400).json({
                message: 'Tanggal tidak boleh sudah lewat'
            });
        }
    }

    next();
};

module.exports = {
    jadwalIdValidation,
    tanggalValidation
};