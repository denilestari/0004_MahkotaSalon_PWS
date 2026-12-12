const {
    Keranjang,
    Layanan
} = require('../models');

const keranjangService = {

    async getAll(idUser) {
        const items = await Keranjang.findAll(idUser);

        const totalHarga = items.reduce(
            (total, item) => total + Number(item.harga),
            0
        );

        return {
            items: items,
            jumlah_layanan: items.length,
            total_harga: totalHarga
        };
    },

    async add(idUser, idLayanan) {
        const layanan = await Layanan.findById(idLayanan);

        if (!layanan) {
            throw new Error('Layanan tidak ditemukan');
        }

        const item = await Keranjang.create(
            idUser,
            idLayanan
        );

        if (!item) {
            throw new Error(
                'Layanan sudah ada di keranjang'
            );
        }

        return {
            message: 'Layanan berhasil ditambahkan',
            data: item
        };
    },

    async remove(idUser, idKeranjang) {
        const deleted = await Keranjang.remove(
            idUser,
            idKeranjang
        );

        if (!deleted) {
            throw new Error('Item tidak ditemukan');
        }

        return {
            message: 'Layanan berhasil dihapus'
        };
    },

    async clear(idUser) {
        await Keranjang.clear(idUser);

        return {
            message: 'Keranjang berhasil dikosongkan'
        };
    }
};

module.exports = keranjangService;