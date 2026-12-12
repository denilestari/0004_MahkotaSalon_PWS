const pemesananValidation = (req, res, next) => {
    const { id_jadwal } = req.body;

    if (!id_jadwal) {
        return res.status(400).json({
            message: 'Jadwal wajib dipilih'
        });
    }

    const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id_jadwal)) {
        return res.status(400).json({
            message: 'ID jadwal tidak valid'
        });
    }

    next();
};

module.exports = {
    pemesananValidation
};