const { pool } = require('../config/database');

const Keranjang = {

    async findAll(idUser) {
        const result = await pool.query(
            `SELECT k.id_keranjang,
                    k.id_user,
                    k.id_jadwal,
                    l.id_layanan,
                    l.nama_layanan,
                    l.harga,
                    l.gambar,
                    l.deskripsi,
                    j.tanggal,
                    j.jam_mulai,
                    j.jam_selesai,
                    j.kuota,
                    j.tersedia
             FROM keranjang k
             JOIN layanan l
                ON k.id_layanan = l.id_layanan
             LEFT JOIN jadwal j
                ON k.id_jadwal = j.id_jadwal
             WHERE k.id_user = $1
             ORDER BY k.created_at`,
            [idUser]
        );

        return result.rows;
    },

    async create(idUser, idLayanan, idJadwal, db = pool) {
        const result = await db.query(
            `INSERT INTO keranjang
             (id_user, id_layanan, id_jadwal)
             VALUES ($1, $2, $3)
             ON CONFLICT (id_user, id_layanan)
             DO NOTHING
             RETURNING *`,
            [idUser, idLayanan, idJadwal]
        );

        return result.rows[0];
    },

    async remove(idUser, idKeranjang, db = pool) {
        const result = await db.query(
            `DELETE FROM keranjang
             WHERE id_user = $1
             AND id_keranjang = $2`,
            [idUser, idKeranjang]
        );

        return result.rowCount;
    },

    async clear(idUser, db = pool) {
        const result = await db.query(
            `DELETE FROM keranjang
             WHERE id_user = $1`,
            [idUser]
        );

        return result.rowCount;
    }
};

module.exports = Keranjang;