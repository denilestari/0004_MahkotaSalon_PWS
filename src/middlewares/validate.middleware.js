const validateMiddleware = (requiredFields) => {
    return (req, res, next) => {
        const body = req.body || {};

        const missingFields = requiredFields.filter(
            field =>
                body[field] === undefined ||
                body[field] === null ||
                body[field] === ''
        );

        if (missingFields.length > 0) {
            return res.status(400).json({
                message: 'Data belum lengkap',
                fields: missingFields
            });
        }

        next();
    };
};

module.exports = validateMiddleware;