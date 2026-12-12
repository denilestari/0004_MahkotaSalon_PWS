const { pool } = require('../config/database');

const Jadwal = {
    async findAll() {
        const result = await pool.query(
            `SELECT * FROM jadwal
             WHERE tanggal + jam_mulai > LOCALTIMESTAMP
             ORDER BY tanggal, jam_mulai`
        );

        return result.rows;
    },

    async findById(id) {
        const result = await pool.query(
            'SELECT * FROM jadwal WHERE id_jadwal = $1',
            [id]
        );

        return result.rows[0];
    },

    async findByTanggal(tanggal) {
        const result = await pool.query(
            `SELECT * FROM jadwal
             WHERE tanggal = $1
             ORDER BY jam_mulai`,
            [tanggal]
        );

        return result.rows;
    }
};

module.exports = Jadwal;