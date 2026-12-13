const crypto = require('crypto');
const { pool } = require('../config/database');

const {
    Pemesanan,
    DetailPemesanan
} = require('../models');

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

async function kunciJadwal(client, ids) {
    const result = await client.query(
        `SELECT *,
                tanggal + jam_mulai >
                (clock_timestamp()
                 AT TIME ZONE 'Asia/Jakarta')
                AS belum_lewat
         FROM jadwal
         WHERE id_jadwal = ANY($1::uuid[])
         ORDER BY id_jadwal
         FOR UPDATE`,
        [ids]
    );

    return new Map(
        result.rows.map(j => [j.id_jadwal, j])
    );
}

function validasiJadwal(jadwal) {
    if (!jadwal || !jadwal.belum_lewat) {
        gagal('Jadwal tidak ditemukan atau sudah lewat');
    }

    if (!jadwal.tersedia || jadwal.kuota <= 0) {
        gagal('Jadwal sudah penuh', 409);
    }
}

async function kurangiKuota(client, idJadwal) {
    const result = await client.query(
        `UPDATE jadwal
         SET kuota = kuota - 1,
             tersedia = (kuota - 1 > 0)
         WHERE id_jadwal = $1
         AND kuota > 0
         AND tersedia = TRUE
         AND tanggal + jam_mulai >
             (clock_timestamp()
              AT TIME ZONE 'Asia/Jakarta')`,
        [idJadwal]
    );

    if (result.rowCount === 0) {
        gagal('Jadwal sudah penuh atau tidak tersedia', 409);
    }
}

async function kembalikanKuota(client, idJadwal) {
    await client.query(
        `UPDATE jadwal
         SET kuota = kuota + 1,
             tersedia = TRUE
         WHERE id_jadwal = $1`,
        [idJadwal]
    );
}

async function ambilPesanan(
    client,
    idUser,
    idPemesanan
) {
    const result = await client.query(
        `SELECT * FROM pemesanan
         WHERE id_pemesanan = $1
         AND id_user = $2
         FOR UPDATE`,
        [idPemesanan, idUser]
    );

    const pesanan = result.rows[0];

    if (!pesanan) {
        gagal('Pemesanan tidak ditemukan', 404);
    }

    if (pesanan.status !== 'Menunggu') {
        gagal(
            'Hanya pesanan Menunggu yang dapat diubah atau dibatalkan',
            409
        );
    }

    return pesanan;
}

async function tambahDetail(
    client,
    idPemesanan,
    items
) {
    for (const item of items) {
        await client.query(
            `INSERT INTO detail_pemesanan
             (id_pemesanan, id_layanan, harga)
             VALUES ($1, $2, $3)`,
            [
                idPemesanan,
                item.id_layanan,
                item.harga
            ]
        );
    }
}

function hitungTotal(items) {
    const totalSen = items.reduce(
        (total, item) =>
            total + Math.round(Number(item.harga) * 100),
        0
    );

    return (totalSen / 100).toFixed(2);
}

const pemesananService = {

    async create(idUser, data = {}) {
        return transaksi(idUser, async (client) => {

            const result = await client.query(
                `SELECT k.id_keranjang,
                        k.id_jadwal,
                        l.id_layanan,
                        l.harga
                 FROM keranjang k
                 JOIN layanan l
                    ON k.id_layanan = l.id_layanan
                 WHERE k.id_user = $1
                 FOR UPDATE OF k`,
                [idUser]
            );

            const items = result.rows;

            if (items.length === 0) {
                gagal('Keranjang masih kosong');
            }

            const kelompok = new Map();

            for (const item of items) {

                if (!item.id_jadwal) {
                    gagal(
                        'Semua layanan harus memiliki jadwal'
                    );
                }

                if (!kelompok.has(item.id_jadwal)) {
                    kelompok.set(item.id_jadwal, []);
                }

                kelompok.get(item.id_jadwal).push(item);
            }

            const idsJadwal = [...kelompok.keys()].sort();

            const jadwalMap = await kunciJadwal(
                client,
                idsJadwal
            );

            // Periksa semua jadwal sebelum membuat pesanan.
            for (const idJadwal of idsJadwal) {
                validasiJadwal(jadwalMap.get(idJadwal));
            }

            const daftarPesanan = [];

            for (const idJadwal of idsJadwal) {

                const layanan = kelompok.get(idJadwal);

                const totalHarga = hitungTotal(layanan);

                const kode = 'MKS-' +
                    crypto.randomBytes(6)
                        .toString('hex')
                        .toUpperCase();

                const pesananResult = await client.query(
                    `INSERT INTO pemesanan
                     (kode_pemesanan,
                      id_user,
                      id_jadwal,
                      status,
                      total_harga,
                      catatan)
                     VALUES ($1, $2, $3, $4, $5, $6)
                     RETURNING *`,
                    [
                        kode,
                        idUser,
                        idJadwal,
                        'Menunggu',
                        totalHarga,
                        data.catatan ?? null
                    ]
                );

                const pesanan = pesananResult.rows[0];

                await tambahDetail(
                    client,
                    pesanan.id_pemesanan,
                    layanan
                );

                await kurangiKuota(client, idJadwal);

                daftarPesanan.push(pesanan);
            }

            // Keranjang dihapus hanya jika semua pesanan berhasil.
            await client.query(
                `DELETE FROM keranjang
                 WHERE id_user = $1
                 AND id_keranjang = ANY($2::uuid[])`,
                [
                    idUser,
                    items.map(item => item.id_keranjang)
                ]
            );

            return {
                message: 'Pemesanan berhasil dibuat',
                jumlah_pemesanan: daftarPesanan.length,
                data: daftarPesanan
            };
        });
    },

    async getAll(idUser) {
        return Pemesanan.findAll(idUser);
    },

    async getById(idUser, idPemesanan) {
        const pesanan = await Pemesanan.findById(
            idUser,
            idPemesanan
        );

        if (!pesanan) {
            gagal('Pemesanan tidak ditemukan', 404);
        }

        const detail =
            await DetailPemesanan.findByPemesanan(
                idUser,
                pesanan.id_pemesanan
            );

        return {
            ...pesanan,
            detail
        };
    },

    async getByKode(idUser, kode) {
        const pesanan = await Pemesanan.findByKode(
            idUser,
            kode
        );

        if (!pesanan) {
            gagal('Pemesanan tidak ditemukan', 404);
        }

        const detail =
            await DetailPemesanan.findByPemesanan(
                idUser,
                pesanan.id_pemesanan
            );

        return {
            ...pesanan,
            detail
        };
    },

    async update(idUser, idPemesanan, data) {
        return transaksi(idUser, async (client) => {

            const pesanan = await ambilPesanan(
                client,
                idUser,
                idPemesanan
            );

            const jadwalLama = pesanan.id_jadwal;

            const jadwalBaru =
                data.id_jadwal ?? jadwalLama;

            const jadwalBerubah =
                jadwalBaru !== jadwalLama;

            const jadwalMap = await kunciJadwal(
                client,
                [...new Set([jadwalLama, jadwalBaru])]
            );

            if (jadwalBerubah) {
                validasiJadwal(
                    jadwalMap.get(jadwalBaru)
                );
            } else {
                const jadwal = jadwalMap.get(jadwalLama);

                if (!jadwal || !jadwal.belum_lewat) {
                    gagal('Jadwal pesanan sudah lewat');
                }
            }

            let totalHarga = pesanan.total_harga;

            // Jika layanan diubah, ambil harga dari database.
            if (data.id_layanan !== undefined) {

                const layananResult = await client.query(
                    `SELECT id_layanan, harga
                     FROM layanan
                     WHERE id_layanan = ANY($1::uuid[])`,
                    [data.id_layanan]
                );

                const layanan = layananResult.rows;

                if (
                    layanan.length !==
                    data.id_layanan.length
                ) {
                    gagal(
                        'Salah satu layanan tidak ditemukan',
                        404
                    );
                }

                totalHarga = hitungTotal(layanan);

                await client.query(
                    `DELETE FROM detail_pemesanan
                     WHERE id_pemesanan = $1`,
                    [idPemesanan]
                );

                await tambahDetail(
                    client,
                    idPemesanan,
                    layanan
                );
            }

            // Kuota hanya berubah jika jadwal berubah.
            if (jadwalBerubah) {

                await kurangiKuota(
                    client,
                    jadwalBaru
                );

                await kembalikanKuota(
                    client,
                    jadwalLama
                );
            }

            const catatan =
                data.catatan !== undefined
                    ? data.catatan
                    : pesanan.catatan;

            const result = await client.query(
                `UPDATE pemesanan
                 SET id_jadwal = $1,
                     total_harga = $2,
                     catatan = $3,
                     updated_at = NOW()
                 WHERE id_pemesanan = $4
                 AND id_user = $5
                 RETURNING *`,
                [
                    jadwalBaru,
                    totalHarga,
                    catatan,
                    idPemesanan,
                    idUser
                ]
            );

            return {
                message: 'Pemesanan berhasil diubah',
                data: result.rows[0]
            };
        });
    },

    async cancel(idUser, idPemesanan) {
        return transaksi(idUser, async (client) => {

            const pesanan = await ambilPesanan(
                client,
                idUser,
                idPemesanan
            );

            await client.query(
                `UPDATE pemesanan
                 SET status = 'Dibatalkan',
                     updated_at = NOW()
                 WHERE id_pemesanan = $1
                 AND id_user = $2`,
                [idPemesanan, idUser]
            );

            await kembalikanKuota(
                client,
                pesanan.id_jadwal
            );

            return {
                message: 'Pemesanan berhasil dibatalkan'
            };
        });
    }
};

module.exports = pemesananService;