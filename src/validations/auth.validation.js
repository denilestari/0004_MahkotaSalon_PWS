const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const namaRegex = /^[\p{L}][\p{L}\p{M} .'-]*$/u;

const registerValidation = (req, res, next) => {
    const {
        nama_lengkap,
        nama,
        username,
        email,
        password,
        no_telepon
    } = req.body || {};

    const namaInput = nama_lengkap ?? nama;

    if (typeof namaInput !== 'string' || !namaInput.trim()) {
        return res.status(400).json({
            message: 'Nama lengkap wajib diisi'
        });
    }

    const namaBersih = namaInput.trim().replace(/\s+/g, ' ');

    if (namaBersih.length < 2 || namaBersih.length > 100) {
        return res.status(400).json({
            message: 'Nama lengkap harus 2 sampai 100 karakter'
        });
    }

    if (!namaRegex.test(namaBersih)) {
        return res.status(400).json({
            message: 'Nama tidak boleh mengandung angka atau simbol tidak valid'
        });
    }

    if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({
            message: 'Email wajib diisi'
        });
    }

    const emailBersih = email.trim().toLowerCase();

    if (emailBersih.length > 100 || !emailRegex.test(emailBersih)) {
        return res.status(400).json({
            message: 'Format email tidak valid'
        });
    }

    if (username !== undefined) {
        if (
            typeof username !== 'string' ||
            !/^[a-zA-Z0-9_.]{3,50}$/.test(username)
        ) {
            return res.status(400).json({
                message: 'Username harus 3-50 karakter tanpa spasi'
            });
        }
    }

    if (typeof password !== 'string' || !password.trim()) {
        return res.status(400).json({
            message: 'Password wajib diisi'
        });
    }

    if (password.length < 6) {
        return res.status(400).json({
            message: 'Password minimal 6 karakter'
        });
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({
            message: 'Password terlalu panjang'
        });
    }

    if (no_telepon !== undefined && no_telepon !== null) {
        if (
            typeof no_telepon !== 'string' ||
            !/^\+?[0-9]{8,15}$/.test(no_telepon)
        ) {
            return res.status(400).json({
                message: 'Nomor telepon tidak valid'
            });
        }
    }

    req.body.nama = namaBersih;
    req.body.nama_lengkap = namaBersih;
    req.body.email = emailBersih;

    next();
};

const loginValidation = (req, res, next) => {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({
            message: 'Email wajib diisi'
        });
    }

    const emailBersih = email.trim().toLowerCase();

    if (emailBersih.length > 100 || !emailRegex.test(emailBersih)) {
        return res.status(400).json({
            message: 'Format email tidak valid'
        });
    }

    if (typeof password !== 'string' || !password.trim()) {
        return res.status(400).json({
            message: 'Password wajib diisi'
        });
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({
            message: 'Password tidak valid'
        });
    }

    req.body.email = emailBersih;

    next();
};

const refreshValidation = (req, res, next) => {
    const { refresh_token } = req.body || {};

    if (
        typeof refresh_token !== 'string' ||
        !refresh_token.trim() ||
        refresh_token.length > 4096
    ) {
        return res.status(400).json({
            message: 'Refresh token tidak valid'
        });
    }

    next();
};

module.exports = {
    registerValidation,
    loginValidation,
    refreshValidation
};