const { pool } = require('../config/database');

const DetailPemesanan = {
    async findByPemesanan(idUser, idPemesanan) {
        const result = await pool.query(
            `SELECT d.*, l.nama_layanan, l.gambar
             FROM detail_pemesanan d
             JOIN layanan l
             ON d.id_layanan = l.id_layanan
             JOIN pemesanan p
             ON d.id_pemesanan = p.id_pemesanan
             WHERE d.id_pemesanan = $1
             AND p.id_user = $2`,
            [idPemesanan, idUser]
        );

        return result.rows;
    }
};

module.exports = DetailPemesanan;