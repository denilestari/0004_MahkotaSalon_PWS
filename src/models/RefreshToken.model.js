const { pool } = require('../config/database');

const RefreshToken = {
    async create(idUser, tokenHash, expiresAt) {
        const result = await pool.query(
            `INSERT INTO refresh_tokens
            (id_user, token_hash, expires_at)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [idUser, tokenHash, expiresAt]
        );

        return result.rows[0];
    },

    async findByHash(tokenHash) {
        const result = await pool.query(
            `SELECT * FROM refresh_tokens
             WHERE token_hash = $1
             AND revoked = FALSE
             AND expires_at > NOW()`,
            [tokenHash]
        );

        return result.rows[0];
    },

    async revoke(tokenHash) {
        const result = await pool.query(
            `UPDATE refresh_tokens
             SET revoked = TRUE
             WHERE token_hash = $1`,
            [tokenHash]
        );

        return result.rowCount;
    }
};

module.exports = RefreshToken;