const roleMiddleware = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                message: 'Autentikasi diperlukan'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Hak akses ditolak'
            });
        }

        next();
    };
};

module.exports = roleMiddleware;