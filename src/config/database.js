require('dotenv').config();

const { Sequelize } = require('sequelize');
const { Pool } = require('pg');

const url = process.env.DATABASE_URL ||
    process.env.POSTGRES_URL;

const ssl = process.env.DB_SSL === 'true' ||
    process.env.VERCEL === '1'
    ? {
        rejectUnauthorized: true,
        ...(process.env.DB_SSL_CA
            ? {
                ca: process.env.DB_SSL_CA
                    .replace(/\\n/g, '\n')
            }
            : {})
    }
    : false;

const max = Number(process.env.DB_POOL_MAX || 2);
const host = process.env.DB_HOST || 'localhost';
const port = Number(process.env.DB_PORT || 5432);
const user = process.env.DB_USER || 'postgres';
const password = process.env.DB_PASSWORD || '';
const database = process.env.DB_NAME || 'postgres';

const connection = url ? new URL(url) : null;

if (connection) {
    connection.searchParams.delete('sslmode');
}

const connectionString = connection
    ? connection.toString()
    : null;

const options = {
    dialect: 'postgres',
    logging: false,
    dialectOptions: { ssl },
    pool: {
        max,
        min: 0,
        acquire: 10000,
        idle: 10000
    }
};

const sequelize = connectionString
    ? new Sequelize(connectionString, options)
    : new Sequelize(
        database,
        user,
        password,
        { ...options, host, port }
    );

// Mempertahankan transaksi database sebelumnya.
const pool = new Pool({
    ...(connectionString
        ? { connectionString }
        : { host, port, user, password, database }),
    ssl,
    max,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000
});

const connectDB = async () => {
    await sequelize.authenticate();
    console.log('Database Connected (Sequelize)');
};

module.exports = {
    sequelize,
    pool,
    connectDB
};