const keys = require('../services/apikey.service');
module.exports = async (req, res, next) => {
    try {
        const key = req.get('X-API-Key');
        const owner = await keys.authenticate(key);
        if (!owner) return res.status(401).json({message:'API Key tidak valid atau sudah dicabut.'});
        req.apiKey = owner;
        next();
    } catch (err) {
        next(err);
    }
};
