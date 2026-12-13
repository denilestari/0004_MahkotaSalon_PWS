const validateMiddleware = (requiredFields) => {
    return (req, res, next) => {
        const body = req.body;

        if (
            !body ||
            typeof body !== 'object' ||
            Array.isArray(body)
        ) {
            return res.status(400).json({
                message: 'Format data tidak valid'
            });
        }

        const missingFields = requiredFields.filter(field => {
            const value = body[field];

            return value === undefined ||
                value === null ||
                (
                    typeof value === 'string' &&
                    !value.trim()
                );
        });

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