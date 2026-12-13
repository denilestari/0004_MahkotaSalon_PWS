const { pool } = require('../config/database');

const Jadwal = {

    async findAll() {
        const result = await pool.query(
            `SELECT
                id_jadwal,
                TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                jam_mulai,
                jam_selesai,
                kuota,
                tersedia
             FROM jadwal
             WHERE tanggal + jam_mulai >
                   (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')
             ORDER BY jadwal.tanggal, jam_mulai`
        );

        return result.rows;
    },

    async findById(id) {
        const result = await pool.query(
            `SELECT
                id_jadwal,
                TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                jam_mulai,
                jam_selesai,
                kuota,
                tersedia
             FROM jadwal
             WHERE id_jadwal = $1`,
            [id]
        );

        return result.rows[0];
    },

    async findByTanggal(tanggal) {
        const result = await pool.query(
            `SELECT
                id_jadwal,
                TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                jam_mulai,
                jam_selesai,
                kuota,
                tersedia
             FROM jadwal
             WHERE tanggal = $1
             AND tanggal + jam_mulai >
                 (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')
             ORDER BY jam_mulai`,
            [tanggal]
        );

        return result.rows;
    }
};

module.exports = Jadwal;