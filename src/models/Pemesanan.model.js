const { pool } = require('../config/database');

const Pemesanan = {

    async findAll(idUser) {
        const result = await pool.query(
            `SELECT p.*, j.tanggal,
                    j.jam_mulai, j.jam_selesai
             FROM pemesanan p
             JOIN jadwal j
                ON p.id_jadwal = j.id_jadwal
             WHERE p.id_user = $1
             ORDER BY p.created_at DESC`,
            [idUser]
        );

        return result.rows;
    },

    async findById(idUser, idPemesanan) {
        const result = await pool.query(
            `SELECT p.*, j.tanggal,
                    j.jam_mulai, j.jam_selesai
             FROM pemesanan p
             JOIN jadwal j
                ON p.id_jadwal = j.id_jadwal
             WHERE p.id_pemesanan = $1
             AND p.id_user = $2`,
            [idPemesanan, idUser]
        );

        return result.rows[0];
    },

    async findByKode(idUser, kode) {
        const result = await pool.query(
            `SELECT p.*, j.tanggal,
                    j.jam_mulai, j.jam_selesai
             FROM pemesanan p
             JOIN jadwal j
                ON p.id_jadwal = j.id_jadwal
             WHERE p.kode_pemesanan = $1
             AND p.id_user = $2`,
            [kode, idUser]
        );

        return result.rows[0];
    }
};

module.exports = Pemesanan;