const {
    registerValidation,
    loginValidation,
    refreshValidation
} = require('./auth.validation');

const isId = (value) => {
    if (typeof value !== 'number' &&
        (typeof value !== 'string' || !/^[1-9]\d*$/.test(value))) {
        return false;
    }

    const id = Number(value);
    return Number.isInteger(id) &&
        id >= 1 && id <= 2147483647;
};

const isTanggalValid = (value) => {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const tanggal = new Date(value + 'T00:00:00Z');

    return !Number.isNaN(tanggal.getTime()) &&
        tanggal.toISOString().slice(0, 10) === value;
};

const isKodePemesanan = (value) => {
    return typeof value === 'string' &&
        /^MKS-[A-F0-9]{12}$/.test(value);
};

module.exports = {
    registerValidation,
    loginValidation,
    refreshValidation,
    isId,
    isTanggalValid,
    isKodePemesanan
};