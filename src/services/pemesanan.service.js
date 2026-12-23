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
         WHERE id_jadwal = ANY($1::integer[])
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
             (id_pemesanan, id_layanan, harga, jumlah)
             VALUES ($1, $2, $3, $4)`,
            [
                idPemesanan,
                item.id_layanan,
                item.harga,
                item.jumlah ?? 1
            ]
        );
    }
}

function hitungTotal(items) {
    const totalSen = items.reduce(
        (total, item) =>
            total + Math.round(Number(item.harga) * 100) * (item.jumlah ?? 1),
        0
    );

    return (totalSen / 100).toFixed(2);
}

const pemesananService = {

    async create(idUser, data = {}) {
        if (!Number.isInteger(data.id_layanan) || data.id_layanan < 1 ||
            !Number.isInteger(data.id_jadwal) || data.id_jadwal < 1 ||
            !Number.isInteger(data.jumlah ?? 1) || (data.jumlah ?? 1) < 1 || (data.jumlah ?? 1) > 20) {
            gagal('ID layanan, ID jadwal, dan jumlah 1–20 harus valid');
        }
        return transaksi(idUser, async client => {
            const result = await client.query(
                'SELECT id_layanan,harga FROM layanan WHERE id_layanan=$1',
                [data.id_layanan]
            );
            if (!result.rows[0]) gagal('Layanan tidak ditemukan',404);
            const slots = await kunciJadwal(client,[data.id_jadwal]);
            validasiJadwal(slots.get(data.id_jadwal));
            const item = {...result.rows[0], jumlah:data.jumlah ?? 1};
            const kode = 'MKS-' + crypto.randomBytes(6).toString('hex').toUpperCase();
            const created = await client.query(
                `INSERT INTO pemesanan
                (kode_pemesanan,id_user,id_jadwal,status,total_harga,catatan)
                VALUES ($1,$2,$3,'Menunggu',$4,$5) RETURNING *`,
                [kode,idUser,data.id_jadwal,hitungTotal([item]),data.catatan ?? null]
            );
            const order = created.rows[0];
            await tambahDetail(client,order.id_pemesanan,[item]);
            await kurangiKuota(client,data.id_jadwal);
            return {message:'Pemesanan berhasil dibuat',jumlah_pemesanan:1,data:[order]};
        });
    },

    async getAll(idUser, search) {
        const rows = await Pemesanan.findAll(idUser);
        const q = typeof search === 'string' ? search.trim().toLowerCase() : '';
        if (!q) return rows;
        return rows.filter(row => String(row.id_pemesanan).includes(q) ||
            String(row.kode_pemesanan).toLowerCase().includes(q) ||
            String(row.status).toLowerCase().includes(q));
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
                     WHERE id_layanan = ANY($1::integer[])`,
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

                const sebelumnya = await client.query(
                    'SELECT id_layanan,jumlah FROM detail_pemesanan WHERE id_pemesanan=$1',
                    [idPemesanan]);
                const counts = new Map(sebelumnya.rows.map(x=>[x.id_layanan,x.jumlah]));
                layanan.forEach(x=>{x.jumlah=counts.get(x.id_layanan) ?? 1;});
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

            // Perubahan jumlah per detail memakai harga satuan yang tersimpan.
            if (data.jumlah !== undefined) {
                const details = await client.query(
                    'SELECT id_detail,harga,jumlah FROM detail_pemesanan WHERE id_pemesanan=$1 FOR UPDATE',
                    [idPemesanan]);
                if (data.id_detail === undefined && details.rows.length !== 1)
                    gagal('Pilih ID detail untuk pesanan dengan beberapa layanan');
                const item = data.id_detail === undefined ? details.rows[0] :
                    details.rows.find(x=>x.id_detail === data.id_detail);
                if (!item) gagal('Detail pesanan tidak ditemukan',404);
                await client.query('UPDATE detail_pemesanan SET jumlah=$1 WHERE id_detail=$2 AND id_pemesanan=$3',
                    [data.jumlah,item.id_detail,idPemesanan]);
                item.jumlah=data.jumlah;
                totalHarga=hitungTotal(details.rows);
            }

            // Kuota hanya berubah jika jadwal berubah (satu kuota per pemesanan).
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

    async remove(idUser,idPemesanan) {
        return transaksi(idUser,async client=>{
            // ambilPesanan memastikan kepemilikan dan status Menunggu, lalu mengunci baris.
            const pesanan = await ambilPesanan(client,idUser,idPemesanan);
            await client.query('DELETE FROM detail_pemesanan WHERE id_pemesanan=$1',[idPemesanan]);
            await client.query('DELETE FROM pemesanan WHERE id_pemesanan=$1 AND id_user=$2',[idPemesanan,idUser]);
            await kembalikanKuota(client,pesanan.id_jadwal);
            return {message:'Pemesanan berhasil dihapus dan kuota dikembalikan'};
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