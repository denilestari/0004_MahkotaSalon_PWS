const { pool } = require('../config/database');

const Layanan = {
    async findAll() {
        const result = await pool.query(
            `SELECT * FROM layanan
             ORDER BY nama_layanan ASC`
        );

        return result.rows;
    },

    async findById(id) {
        const result = await pool.query(
            'SELECT * FROM layanan WHERE id_layanan = $1',
            [id]
        );

        return result.rows[0];
    },

    async search(keyword) {
        const result = await pool.query(
            `SELECT * FROM layanan
             WHERE nama_layanan ILIKE $1
             ORDER BY nama_layanan ASC`,
            [`%${keyword}%`]
        );

        return result.rows;
    }
};

module.exports = Layanan;