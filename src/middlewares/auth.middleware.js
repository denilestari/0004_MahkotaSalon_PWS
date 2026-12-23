const jwt = require('jsonwebtoken');

const { User } = require('../models');
const { isId } = require('../validations/validation');

const authMiddleware = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (typeof authHeader !== 'string') {
        return res.status(401).json({
            message: 'Access token tidak ditemukan'
        });
    }

    const match = /^Bearer\s+(\S+)$/i.exec(authHeader);

    if (!match || match[1].length > 4096) {
        return res.status(401).json({
            message: 'Format access token tidak valid'
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(
            match[1],
            process.env.ACCESS_TOKEN_SECRET,
            { algorithms: ['HS256'] }
        );

        if (
            typeof decoded !== 'object' ||
            !isId(decoded.id) ||
            typeof decoded.exp !== 'number'
        ) {
            return res.status(401).json({
                message: 'Access token tidak valid'
            });
        }

    } catch (error) {
        return res.status(401).json({
            message: error.name === 'TokenExpiredError'
                ? 'Access token telah kedaluwarsa'
                : 'Access token tidak valid'
        });
    }

    try {
        const user = await User.findById(Number(decoded.id));

        if (!user) {
            return res.status(401).json({
                message: 'Pengguna tidak ditemukan'
            });
        }

        req.user = {
    id: user.id_user,
    email: user.email,
    role: decoded.role ?? 'pelanggan'
};

        next();

    } catch (error) {
        next(error);
    }
};

module.exports = authMiddleware;