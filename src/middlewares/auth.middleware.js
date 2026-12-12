const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Access token tidak ditemukan'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET,
            { algorithms: ['HS256'] }
        );

        req.user = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            message: error.name === 'TokenExpiredError'
                ? 'Access token telah kedaluwarsa'
                : 'Access token tidak valid'
        });
    }
};

module.exports = authMiddleware;