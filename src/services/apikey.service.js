const { pool } = require('../config/database');
const { Keranjang } = require('../models');

function gagal(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    throw error;
}

async function transaksi(idUser, callback) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        await client.query(
            `SELECT id_user FROM users
             WHERE id_user = $1
             FOR UPDATE`,
            [idUser]
        );

        const result = await callback(client);

        await client.query('COMMIT');

        return result;

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;

    } finally {
        client.release();
    }
}

const keranjangService = {

    async getAll(idUser) {
        const items = await Keranjang.findAll(idUser);

        const totalHarga = items.reduce(
            (total, item) =>
                total + Number(item.harga),
            0
        );

        return {
            items,
            jumlah_layanan: items.length,
            total_harga: totalHarga
        };
    },

    async add(idUser, idLayanan, idJadwal) {
        return transaksi(idUser, async (client) => {

            const layananResult = await client.query(
                `SELECT id_layanan FROM layanan
                 WHERE id_layanan = $1`,
                [idLayanan]
            );

            if (!layananResult.rows[0]) {
                gagal('Layanan tidak ditemukan', 404);
            }

            const jadwalResult = await client.query(
                `SELECT * FROM jadwal
                 WHERE id_jadwal = $1
                 AND tanggal + jam_mulai >
                     (clock_timestamp()
                      AT TIME ZONE 'Asia/Jakarta')
                 FOR UPDATE`,
                [idJadwal]
            );

            const jadwal = jadwalResult.rows[0];

            if (!jadwal) {
                gagal(
                    'Jadwal tidak ditemukan atau sudah lewat'
                );
            }

            if (!jadwal.tersedia || jadwal.kuota <= 0) {
                gagal('Jadwal sudah penuh', 409);
            }

            const item = await Keranjang.create(
                idUser,
                idLayanan,
                idJadwal,
                client
            );

            if (!item) {
                gagal(
                    'Layanan sudah ada di keranjang',
                    409
                );
            }

            return {
                message: 'Layanan berhasil ditambahkan',
                data: item
            };
        });
    },

    async remove(idUser, idKeranjang) {
        return transaksi(idUser, async (client) => {

            const deleted = await Keranjang.remove(
                idUser,
                idKeranjang,
                client
            );

            if (!deleted) {
                gagal('Item tidak ditemukan', 404);
            }

            return {
                message: 'Layanan berhasil dihapus'
            };
        });
    },

    async clear(idUser) {
        return transaksi(idUser, async (client) => {

            await Keranjang.clear(idUser, client);

            return {
                message: 'Keranjang berhasil dikosongkan'
            };
        });
    }
};

module.exports = keranjangService;