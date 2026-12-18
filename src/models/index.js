const { DataTypes: T, Op, literal } = require('sequelize');
const { sequelize, pool } = require('../config/database');

const pk = () => ({
    type: T.UUID,
    primaryKey: true,
    defaultValue: T.UUIDV4
});

const fk = () => ({
    type: T.UUID,
    allowNull: false
});

const str = (n, allowNull = false) => ({
    type: T.STRING(n),
    allowNull
});

const dateNow = () => ({
    type: T.DATE,
    allowNull: false,
    defaultValue: T.NOW
});

const define = (name, tableName, fields, indexes = []) =>
    sequelize.define(name, fields, {
        tableName,
        timestamps: false,
        indexes
    });

// MODEL USER
const Users = define('User', 'users', {
    id_user: pk(),
    nama_lengkap: str(100),
    username: { ...str(50), unique: true },
    email: { ...str(100), unique: true },
    password_hash: str(255),
    no_telepon: str(20, true),
    created_at: dateNow()
});

// MODEL REFRESH TOKEN
const Tokens = define('RefreshToken', 'refresh_tokens', {
    id_token: pk(),
    id_user: fk(),
    token_hash: str(255),
    expires_at: {
        type: T.DATE,
        allowNull: false
    },
    revoked: {
        type: T.BOOLEAN,
        defaultValue: false,
        allowNull: false
    },
    created_at: dateNow()
});

// MODEL LAYANAN
const Layanans = define('Layanan', 'layanan', {
    id_layanan: pk(),
    nama_layanan: str(100),
    deskripsi: T.TEXT,
    harga: {
        type: T.DECIMAL(12, 2),
        allowNull: false
    },
    durasi_menit: T.INTEGER,
    gambar: T.STRING(255),
    created_at: dateNow()
});

// MODEL JADWAL
const Jadwals = define('Jadwal', 'jadwal', {
    id_jadwal: pk(),
    tanggal: {
        type: T.DATEONLY,
        allowNull: false
    },
    jam_mulai: {
        type: T.TIME,
        allowNull: false
    },
    jam_selesai: {
        type: T.TIME,
        allowNull: false
    },
    kuota: {
        type: T.INTEGER,
        allowNull: false
    },
    tersedia: {
        type: T.BOOLEAN,
        allowNull: false
    }
});

// MODEL KERANJANG
const Keranjangs = define('Keranjang', 'keranjang', {
    id_keranjang: pk(),
    id_user: fk(),
    id_layanan: fk(),
    id_jadwal: fk(),
    created_at: dateNow()
}, [{
    unique: true,
    fields: ['id_user', 'id_layanan']
}]);

// MODEL PEMESANAN
const Pesanans = define('Pemesanan', 'pemesanan', {
    id_pemesanan: pk(),
    kode_pemesanan: { ...str(20), unique: true },
    id_user: fk(),
    id_jadwal: fk(),
    status: {
        ...str(20),
        defaultValue: 'Menunggu'
    },
    total_harga: {
        type: T.DECIMAL(12, 2),
        allowNull: false
    },
    catatan: T.TEXT,
    created_at: dateNow(),
    updated_at: dateNow()
});

// MODEL DETAIL PEMESANAN
const Details = define(
    'DetailPemesanan',
    'detail_pemesanan',
    {
        id_detail: pk(),
        id_pemesanan: fk(),
        id_layanan: fk(),
        harga: {
            type: T.DECIMAL(12, 2),
            allowNull: false
        }
    },
    [{
        unique: true,
        fields: ['id_pemesanan', 'id_layanan']
    }]
);

// RELASI DATABASE
function relasi(parent, child, key, many, one) {
    parent.hasMany(child, {
        foreignKey: key,
        as: many
    });

    child.belongsTo(parent, {
        foreignKey: key,
        as: one
    });
}

relasi(Users, Tokens, 'id_user', 'refreshTokens', 'user');
relasi(Users, Keranjangs, 'id_user', 'keranjang', 'user');
relasi(Users, Pesanans, 'id_user', 'pemesanan', 'user');
relasi(Layanans, Keranjangs, 'id_layanan', 'keranjang', 'layanan');
relasi(Jadwals, Keranjangs, 'id_jadwal', 'keranjang', 'jadwal');
relasi(Jadwals, Pesanans, 'id_jadwal', 'pemesanan', 'jadwal');
relasi(Pesanans, Details, 'id_pemesanan', 'detail', 'pemesanan');
relasi(Layanans, Details, 'id_layanan', 'detailPemesanan', 'layanan');

const plain = row =>
    row ? row.get({ plain: true }) : null;

const publicFields = [
    'id_user',
    'nama_lengkap',
    'username',
    'email',
    'no_telepon'
];

const userPublic = row =>
    Object.fromEntries(
        publicFields.map(key => [key, row[key]])
    );

// USER OPERATIONS
const User = {
    findByEmail: email => Users.findOne({
        where: { email },
        raw: true
    }),

    findByUsername: username => Users.findOne({
        where: { username },
        raw: true
    }),

    findById: id => Users.findByPk(id, {
        attributes: publicFields,
        raw: true
    }),

    async create(data) {
        return userPublic(await Users.create(data));
    }
};

// REFRESH TOKEN OPERATIONS
const RefreshToken = {
    async create(id_user, token_hash, expires_at) {
        return plain(await Tokens.create({
            id_user,
            token_hash,
            expires_at
        }));
    },

    findByHash: token_hash => Tokens.findOne({
        where: {
            token_hash,
            revoked: false,
            expires_at: { [Op.gt]: new Date() }
        },
        raw: true
    }),

    async revoke(token_hash) {
        const [count] = await Tokens.update(
            { revoked: true },
            { where: { token_hash } }
        );

        return count;
    }
};

// LAYANAN OPERATIONS
const Layanan = {
    findAll: () => Layanans.findAll({
        order: [['nama_layanan', 'ASC']],
        raw: true
    }),

    findById: id => Layanans.findByPk(id, {
        raw: true
    }),

    search: keyword => Layanans.findAll({
        where: {
            nama_layanan: {
                [Op.iLike]: '%' + keyword + '%'
            }
        },
        order: [['nama_layanan', 'ASC']],
        raw: true
    })
};

// JADWAL OPERATIONS
const belumLewat = literal(
    "tanggal + jam_mulai > " +
    "(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')"
);

const Jadwal = {
    findAll: () => Jadwals.findAll({
        where: {
            [Op.and]: [belumLewat]
        },
        order: [
            ['tanggal', 'ASC'],
            ['jam_mulai', 'ASC']
        ],
        raw: true
    }),

    findById: id => Jadwals.findByPk(id, {
        raw: true
    }),

    findByTanggal: tanggal => Jadwals.findAll({
        where: {
            tanggal,
            [Op.and]: [belumLewat]
        },
        order: [['jam_mulai', 'ASC']],
        raw: true
    })
};

// KERANJANG OPERATIONS
const Keranjang = {
    async findAll(id_user) {
        const rows = await Keranjangs.findAll({
            where: { id_user },
            include: [
                {
                    association: 'layanan',
                    required: true
                },
                {
                    association: 'jadwal',
                    required: false
                }
            ],
            order: [['created_at', 'ASC']]
        });

        return rows.map(row => {
            const k = plain(row);
            const l = k.layanan;
            const j = k.jadwal || {};

            return {
                id_keranjang: k.id_keranjang,
                id_user: k.id_user,
                id_jadwal: k.id_jadwal,
                id_layanan: l.id_layanan,
                nama_layanan: l.nama_layanan,
                harga: l.harga,
                gambar: l.gambar,
                deskripsi: l.deskripsi,
                tanggal: j.tanggal ?? null,
                jam_mulai: j.jam_mulai ?? null,
                jam_selesai: j.jam_selesai ?? null,
                kuota: j.kuota ?? null,
                tersedia: j.tersedia ?? null
            };
        });
    },

    async create(idUser, idLayanan, idJadwal, db = pool) {
        const r = await db.query(
            `INSERT INTO keranjang
             (id_user, id_layanan, id_jadwal)
             VALUES ($1, $2, $3)
             ON CONFLICT (id_user, id_layanan)
             DO NOTHING
             RETURNING *`,
            [idUser, idLayanan, idJadwal]
        );

        return r.rows[0];
    },

    async remove(idUser, idKeranjang, db = pool) {
        const r = await db.query(
            `DELETE FROM keranjang
             WHERE id_user = $1
             AND id_keranjang = $2`,
            [idUser, idKeranjang]
        );

        return r.rowCount;
    },

    async clear(idUser, db = pool) {
        const r = await db.query(
            'DELETE FROM keranjang WHERE id_user = $1',
            [idUser]
        );

        return r.rowCount;
    }
};

// PEMESANAN OPERATIONS
const jadwalInclude = {
    association: 'jadwal',
    required: true
};

function flatOrder(row) {
    if (!row) return null;

    const { jadwal, ...data } = plain(row);

    return {
        ...data,
        tanggal: jadwal.tanggal,
        jam_mulai: jadwal.jam_mulai,
        jam_selesai: jadwal.jam_selesai
    };
}

const Pemesanan = {
    async findAll(id_user) {
        const rows = await Pesanans.findAll({
            where: { id_user },
            include: [jadwalInclude],
            order: [['created_at', 'DESC']]
        });

        return rows.map(flatOrder);
    },

    async findById(id_user, id_pemesanan) {
        return flatOrder(
            await Pesanans.findOne({
                where: { id_user, id_pemesanan },
                include: [jadwalInclude]
            })
        );
    },

    async findByKode(id_user, kode_pemesanan) {
        return flatOrder(
            await Pesanans.findOne({
                where: { id_user, kode_pemesanan },
                include: [jadwalInclude]
            })
        );
    }
};

// DETAIL PEMESANAN OPERATIONS
const DetailPemesanan = {
    async findByPemesanan(id_user, id_pemesanan) {
        const rows = await Details.findAll({
            where: { id_pemesanan },
            include: [
                {
                    association: 'pemesanan',
                    where: { id_user },
                    attributes: [],
                    required: true
                },
                {
                    association: 'layanan',
                    attributes: ['nama_layanan', 'gambar'],
                    required: true
                }
            ]
        });

        return rows.map(row => {
            const { layanan, ...data } = plain(row);

            return {
                ...data,
                nama_layanan: layanan.nama_layanan,
                gambar: layanan.gambar
            };
        });
    }
};

module.exports = {
    sequelize,
    User,
    RefreshToken,
    Layanan,
    Jadwal,
    Keranjang,
    Pemesanan,
    DetailPemesanan,
    entities: {
        User: Users,
        RefreshToken: Tokens,
        Layanan: Layanans,
        Jadwal: Jadwals,
        Keranjang: Keranjangs,
        Pemesanan: Pesanans,
        DetailPemesanan: Details
    }
};