const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const {
    User,
    RefreshToken
} = require('../models');

const hashToken = (token) => {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
};

const generateAccessToken = (user) => {
    return jwt.sign(
        {
            id: user.id_user,
            email: user.email,
            role: 'pelanggan'
        },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: '15m' }
    );
};

const generateRefreshToken = (user) => {
    return jwt.sign(
        {
            id: user.id_user,
            email: user.email
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: '1d',
            jwtid: crypto.randomUUID()
        }
    );
};

const authService = {

    // Registrasi pelanggan
    async register(data) {
        const nama = data.nama_lengkap || data.nama;
        const email = data.email.trim().toLowerCase();

        const existingUser = await User.findByEmail(email);

        if (existingUser) {
            throw new Error('Email sudah terdaftar');
        }

        const username = data.username ||
            email.split('@')[0].slice(0, 30) +
            '_' + crypto.randomBytes(4).toString('hex');

        const existingUsername =
            await User.findByUsername(username);

        if (existingUsername) {
            throw new Error('Username sudah digunakan');
        }

        const passwordHash = await bcrypt.hash(
            data.password,
            10
        );

        const user = await User.create({
            nama_lengkap: nama,
            username: username,
            email: email,
            password_hash: passwordHash,
            no_telepon: data.no_telepon || null
        });

        return {
            message: 'Registrasi berhasil',
            user: {
                id: user.id_user,
                nama: user.nama_lengkap,
                username: user.username,
                email: user.email
            }
        };
    },

    // Login pelanggan
    async login(data) {
        const user = await User.findByEmail(
            data.email.trim().toLowerCase()
        );

        if (!user) {
            throw new Error('Email atau password salah');
        }

        const validPassword = await bcrypt.compare(
            data.password,
            user.password_hash
        );

        if (!validPassword) {
            throw new Error('Email atau password salah');
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        await RefreshToken.create(
            user.id_user,
            hashToken(refreshToken),
            new Date(Date.now() + 24 * 60 * 60 * 1000)
        );

        return {
            message: 'Login berhasil',
            access_token: accessToken,
            refresh_token: refreshToken,
            user: {
                id: user.id_user,
                nama: user.nama_lengkap,
                username: user.username,
                email: user.email
            }
        };
    },

    // Memperbarui access token
    async refresh(refreshToken) {
        if (!refreshToken) {
            throw new Error('Refresh token wajib diisi');
        }

        const decoded = jwt.verify(
            refreshToken,
            process.env.REFRESH_TOKEN_SECRET,
            { algorithms: ['HS256'] }
        );

        const storedToken =
            await RefreshToken.findByHash(
                hashToken(refreshToken)
            );

        if (!storedToken ||
            storedToken.id_user !== decoded.id) {
            throw new Error('Refresh token tidak valid');
        }

        const user = await User.findById(decoded.id);

        if (!user) {
            throw new Error('User tidak ditemukan');
        }

        return {
            message: 'Access token berhasil diperbarui',
            access_token: generateAccessToken(user),
            refresh_token: refreshToken
        };
    },

    // Logout pelanggan
    async logout(refreshToken) {
        if (!refreshToken) {
            throw new Error('Refresh token wajib diisi');
        }

        await RefreshToken.revoke(
            hashToken(refreshToken)
        );

        return {
            message: 'Logout berhasil'
        };
    }
};

module.exports = authService;