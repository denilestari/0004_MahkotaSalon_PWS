const { isId } = require('./validation');

const layananIdValidation = (req, res, next) => {
    const { id } = req.params;

    if (!isId(id)) {
        return res.status(400).json({
            message: 'ID layanan tidak valid'
        });
    }

    req.params.id = Number(id);
    next();
};

const pencarianLayananValidation = (req, res, next) => {
    const { search } = req.query;

    if (search !== undefined) {
        if (
            typeof search !== 'string' ||
            search.length > 100
        ) {
            return res.status(400).json({
                message: 'Kata kunci pencarian tidak valid'
            });
        }
    }

    next();
};

module.exports = {
    layananIdValidation,
    pencarianLayananValidation
};