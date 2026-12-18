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