const crypto = require('node:crypto');
const { pool } = require('../config/database');
const { httpError } = require('./chatbot.service');

const keyPattern = /^mks_[a-f0-9]{64}$/;

const hashKey = key => {
    return crypto
        .createHash('sha256')
        .update(key)
        .digest('hex');
};

const fields =
    'id_key, nama, key_prefix, created_at, revoked_at';

// Generate API Key
async function create(idUser, nama) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        await client.query(
            `SELECT id_user
             FROM users
             WHERE id_user = $1
             FOR UPDATE`,
            [idUser]
        );

        const {
            rows: [limits]
        } = await client.query(
            `SELECT
                COUNT(*) FILTER (
                    WHERE revoked_at IS NULL
                )::int AS aktif,

                COUNT(*) FILTER (
                    WHERE created_at >=
                    NOW() - INTERVAL '1 day'
                )::int AS baru

             FROM api_keys
             WHERE id_user = $1`,
            [idUser]
        );

        if (
            limits.aktif >= 3 ||
            limits.baru >= 10
        ) {
            throw httpError(
                429,
                'Maksimal 3 API Key aktif dan 10 pembuatan per hari.'
            );
        }

        const key =
            'mks_' +
            crypto.randomBytes(32).toString('hex');

        const result = await client.query(
            `INSERT INTO api_keys (
                id_user,
                nama,
                key_prefix,
                key_hash
             )
             VALUES ($1, $2, $3, $4)
             RETURNING ${fields}`,
            [
                idUser,
                nama,
                key.slice(0, 12),
                hashKey(key)
            ]
        );

        await client.query('COMMIT');

        return {
            ...result.rows[0],
            api_key: key
        };

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;

    } finally {
        client.release();
    }
}

// Melihat daftar API Key
async function list(idUser) {
    const result = await pool.query(
        `SELECT ${fields}
         FROM api_keys
         WHERE id_user = $1
         ORDER BY created_at DESC
         LIMIT 100`,
        [idUser]
    );

    return result.rows;
}

// Mencabut API Key
async function revoke(idUser, idKey) {
    const result = await pool.query(
        `UPDATE api_keys
         SET revoked_at = NOW()
         WHERE id_user = $1
           AND id_key = $2
           AND revoked_at IS NULL
         RETURNING id_key`,
        [idUser, idKey]
    );

    if (!result.rowCount) {
        throw httpError(
            404,
            'API Key aktif tidak ditemukan.'
        );
    }
}

// Memeriksa validitas API Key
async function authenticate(key) {
    if (
        typeof key !== 'string' ||
        !keyPattern.test(key)
    ) {
        return null;
    }

    const result = await pool.query(
        `SELECT id_key, id_user
         FROM api_keys
         WHERE key_hash = $1
           AND revoked_at IS NULL`,
        [hashKey(key)]
    );

    return result.rows[0] || null;
}

// Membatasi penggunaan chatbot
async function claimChat(idKey, idUser) {
    const result = await pool.query(
        `UPDATE api_keys

         SET chat_count = CASE
             WHEN chat_day = CURRENT_DATE
             THEN chat_count + 1
             ELSE 1
         END,

         chat_day = CURRENT_DATE,
         last_chat_at = NOW()

         WHERE id_key = $1
           AND id_user = $2
           AND revoked_at IS NULL

           AND (
               last_chat_at IS NULL
               OR last_chat_at <
               NOW() - INTERVAL '5 seconds'
           )

           AND (
               chat_day IS DISTINCT FROM CURRENT_DATE
               OR chat_count < 30
           )

         RETURNING id_key`,
        [idKey, idUser]
    );

    if (!result.rowCount) {
        throw httpError(
            429,
            'Tunggu 5 detik atau coba lagi besok (maksimal 30 chat per key per hari).'
        );
    }
}

module.exports = {
    create,
    list,
    revoke,
    authenticate,
    claimChat
};