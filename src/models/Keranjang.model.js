const { pool } = require('../config/database');

const Keranjang = {
    async findAll(idUser) {
        const result = await pool.query(
            `SELECT k.id_keranjang, k.id_user,
                    l.id_layanan, l.nama_layanan,
                    l.harga, l.gambar, l.deskripsi
             FROM keranjang k
             JOIN layanan l
             ON k.id_layanan = l.id_layanan
             WHERE k.id_user = $1`,
            [idUser]
        );

        return result.rows;
    },

    async create(idUser, idLayanan) {
        const result = await pool.query(
            `INSERT INTO keranjang
             (id_user, id_layanan)
             VALUES ($1, $2)
             ON CONFLICT (id_user, id_layanan)
             DO NOTHING
             RETURNING *`,
            [idUser, idLayanan]
        );

        return result.rows[0];
    },

    async remove(idUser, idKeranjang) {
        const result = await pool.query(
            `DELETE FROM keranjang
             WHERE id_user = $1
             AND id_keranjang = $2`,
            [idUser, idKeranjang]
        );

        return result.rowCount;
    },

    async clear(idUser) {
        const result = await pool.query(
            'DELETE FROM keranjang WHERE id_user = $1',
            [idUser]
        );

        return result.rowCount;
    }
};

module.exports = Keranjang;