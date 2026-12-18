const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.ACCESS_TOKEN_SECRET = 'test-only-secret';
process.env.REFRESH_TOKEN_SECRET = 'refresh-test-only-secret';

const app = require('../index');
const { User, sequelize } = require('../src/models');
const { pool } = require('../src/config/database');

const uid = '00000000-0000-4000-8000-000000000001';

let server;
let base;

before(async () => {
    await new Promise(resolve => {
        server = app.listen(0, '127.0.0.1', resolve);
    });

    base = 'http://127.0.0.1:' +
        server.address().port;
});

after(async () => {
    await new Promise(resolve => server.close(resolve));
    await sequelize.close();
    await pool.end();
});

test('Swagger UI dapat diakses', async () => {
    const response = await fetch(base + '/api-docs');

    assert.equal(response.status, 200);
    assert.match(await response.text(), /SwaggerUIBundle/);

    const openapi = await fetch(base + '/openapi.json');
    assert.equal(openapi.status, 200);

    const spec = await openapi.json();

    const count = Object.values(spec.paths)
        .reduce((n, path) => n + Object.keys(path).length, 0);

    assert.equal(count, 21);
    assert.equal(Object.keys(sequelize.models).length, 7);
});

test('Login kosong menghasilkan status 400', async () => {
    const response = await fetch(base + '/api/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
    });

    assert.equal(response.status, 400);
});

test('Keranjang tanpa token ditolak', async () => {
    const response = await fetch(base + '/api/keranjang');

    assert.equal(response.status, 401);
});

test('Role selain pelanggan ditolak', async t => {
    t.mock.method(User, 'findById', async () => ({
        id_user: uid,
        email: 'demo@example.com'
    }));

    const token = jwt.sign(
        { id: uid, role: 'lain' },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: '5m' }
    );

    const response = await fetch(base + '/api/keranjang', {
        headers: {
            Authorization: 'Bearer ' + token
        }
    });

    assert.equal(response.status, 403);
});

test('Validasi tambah keranjang', async t => {
    t.mock.method(User, 'findById', async () => ({
        id_user: uid,
        email: 'demo@example.com'
    }));

    const token = jwt.sign(
        { id: uid, role: 'pelanggan' },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: '5m' }
    );

    const response = await fetch(base + '/api/keranjang', {
        method: 'POST',
        headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
    });

    assert.equal(response.status, 400);
});