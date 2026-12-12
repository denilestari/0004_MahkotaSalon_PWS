const registerValidation = (req, res, next) => {
    const { nama_lengkap, nama, email, password } = req.body || {};

    if (!(nama_lengkap || nama) ||
        typeof email !== 'string' ||
        typeof password !== 'string') {
        return res.status(400).json({
            message: 'Nama, email dan password wajib diisi'
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
            message: 'Format email tidak valid'
        });
    }

    if (password.length < 6) {
        return res.status(400).json({
            message: 'Password minimal 6 karakter'
        });
    }

    next();
};

const loginValidation = (req, res, next) => {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() || !password) {
        return res.status(400).json({
            message: 'Email dan password wajib diisi'
        });
    }

    next();
};

module.exports = {
    registerValidation,
    loginValidation
};