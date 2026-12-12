const { Layanan } = require('../models');

const layananService = {

    async getAll(keyword) {
        if (keyword) {
            return await Layanan.search(keyword);
        }

        return await Layanan.findAll();
    },

    async getById(id) {
        const layanan = await Layanan.findById(id);

        if (!layanan) {
            throw new Error('Layanan tidak ditemukan');
        }

        return layanan;
    }
};

module.exports = layananService;