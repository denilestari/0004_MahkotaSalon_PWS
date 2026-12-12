const crypto = require('crypto');
const { pool } = require('../config/database');

const {
    Pemesanan,
    DetailPemesanan
} = require('../models');

const pemesananService = {

    async create(idUser, data) {
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            await client.query(
                `SELECT id_user FROM users
                 WHERE id_user = $1 FOR UPDATE`,
                [idUser]
            );

            const jadwalResult = await client.query(
                `SELECT * FROM jadwal
                 WHERE id_jadwal = $1
                 AND tanggal + jam_mulai > LOCALTIMESTAMP
                 FOR UPDATE`,
                [data.id_jadwal]
            );

            const jadwal = jadwalResult.rows[0];

            if (!jadwal) {
                throw new Error('Jadwal tidak ditemukan atau sudah lewat');
            }

            if (jadwal.kuota <= 0 || !jadwal.tersedia) {
                throw new Error('Jadwal sudah penuh');
            }

            const keranjangResult = await client.query(
                `SELECT k.id_keranjang,
                        l.id_layanan, l.harga
                 FROM keranjang k
                 JOIN layanan l
                 ON k.id_layanan = l.id_layanan
                 WHERE k.id_user = $1
                 FOR UPDATE OF k`,
                [idUser]
            );

            const items = keranjangResult.rows;

            if (items.length === 0) {
                throw new Error('Keranjang masih kosong');
            }

            const totalHarga = items.reduce(
                (total, item) =>
                    total + Number(item.harga),
                0
            );

            const kode = 'MKS-' +
                crypto.randomBytes(6)
                    .toString('hex')
                    .toUpperCase();

            const pesananResult = await client.query(
                `INSERT INTO pemesanan
                 (kode_pemesanan, id_user, id_jadwal,
                  status, total_harga, catatan)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING *`,
                [
                    kode,
                    idUser,
                    data.id_jadwal,
                    'Menunggu',
                    totalHarga,
                    data.catatan || null
                ]
            );

            const pesanan = pesananResult.rows[0];

            for (const item of items) {
                await client.query(
                    `INSERT INTO detail_pemesanan
                     (id_pemesanan, id_layanan, harga)
                     VALUES ($1, $2, $3)`,
                    [
                        pesanan.id_pemesanan,
                        item.id_layanan,
                        item.harga
                    ]
                );
            }

            await client.query(
                `UPDATE jadwal
                 SET kuota = kuota - 1,
                     tersedia = (kuota - 1 > 0)
                 WHERE id_jadwal = $1`,
                [data.id_jadwal]
            );

            await client.query(
                `DELETE FROM keranjang
                 WHERE id_user = $1
                 AND id_keranjang = ANY($2::uuid[])`,
                [
                    idUser,
                    items.map(item => item.id_keranjang)
                ]
            );

            await client.query('COMMIT');

            return {
                message: 'Pemesanan berhasil dibuat',
                data: pesanan
            };

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;

        } finally {
            client.release();
        }
    },

    async getAll(idUser) {
        return await Pemesanan.findAll(idUser);
    },

    async getByKode(idUser, kode) {
        const pesanan = await Pemesanan.findByKode(
            idUser,
            kode
        );

        if (!pesanan) {
            throw new Error('Pemesanan tidak ditemukan');
        }

        const detail =
            await DetailPemesanan.findByPemesanan(
                idUser,
                pesanan.id_pemesanan
            );

        return {
            ...pesanan,
            detail: detail
        };
    },

    async cancel(idUser, kode) {
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const result = await client.query(
                `SELECT * FROM pemesanan
                 WHERE kode_pemesanan = $1
                 AND id_user = $2
                 FOR UPDATE`,
                [kode, idUser]
            );

            const pesanan = result.rows[0];

            if (!pesanan) {
                throw new Error('Pemesanan tidak ditemukan');
            }

            if (pesanan.status !== 'Menunggu') {
                throw new Error(
                    'Pemesanan tidak dapat dibatalkan'
                );
            }

            await client.query(
                `UPDATE pemesanan
                 SET status = 'Dibatalkan',
                     updated_at = NOW()
                 WHERE id_pemesanan = $1`,
                [pesanan.id_pemesanan]
            );

            await client.query(
                `UPDATE jadwal
                 SET kuota = kuota + 1,
                     tersedia = TRUE
                 WHERE id_jadwal = $1`,
                [pesanan.id_jadwal]
            );

            await client.query('COMMIT');

            return {
                message: 'Pemesanan berhasil dibatalkan'
            };

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;

        } finally {
            client.release();
        }
    }
};

module.exports = pemesananService;