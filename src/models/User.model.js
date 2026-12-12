const { pool } = require('../config/database');

const User = {
    async findByEmail(email) {
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        return result.rows[0];
    },

    async findByUsername(username) {
        const result = await pool.query(
            'SELECT * FROM users WHERE username = $1',
            [username]
        );

        return result.rows[0];
    },

    async findById(id) {
        const result = await pool.query(
            `SELECT id_user, nama_lengkap, username,
             email, no_telepon
             FROM users WHERE id_user = $1`,
            [id]
        );

        return result.rows[0];
    },

    async create(data) {
        const result = await pool.query(
            `INSERT INTO users
            (nama_lengkap, username, email,
             password_hash, no_telepon)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id_user, nama_lengkap,
            username, email, no_telepon`,
            [
                data.nama_lengkap,
                data.username,
                data.email,
                data.password_hash,
                data.no_telepon
            ]
        );

        return result.rows[0];
    }
};

module.exports = User;