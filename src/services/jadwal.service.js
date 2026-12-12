const { Jadwal } = require('../models');

const jadwalService = {

    async getAll(tanggal) {
        if (tanggal) {
            return await Jadwal.findByTanggal(tanggal);
        }

        return await Jadwal.findAll();
    },

    async getById(id) {
        const jadwal = await Jadwal.findById(id);

        if (!jadwal) {
            throw new Error('Jadwal tidak ditemukan');
        }

        return jadwal;
    }
};

module.exports = jadwalService;