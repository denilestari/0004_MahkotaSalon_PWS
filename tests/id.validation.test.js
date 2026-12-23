const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isId } = require('../src/validations/validation');
const { createPemesananValidation, editPemesananValidation } = require('../src/validations/pemesanan.validation');

function cek(middleware, body) {
    const req = { body };
    let status = 200, lanjut = false;
    const res = {
        status(code) { status = code; return this; },
        json() { return this; }
    };
    middleware(req, res, () => { lanjut = true; });
    return { status, lanjut, body: req.body };
}

test('ID integer positif int32', () => {
    for (const value of [1, 12, '12', 2147483647]) assert.equal(isId(value), true);
    for (const value of [0, -1, 1.5, '1e2', ' 1', '01', null, true, [], 'abc', 2147483648, '00000000-0000-4000-8000-000000000001']) assert.equal(isId(value), false);
});
test('Buat pemesanan menerima ID angka dan normalisasi string', () => {
    const result = cek(createPemesananValidation, { id_layanan: 1, id_jadwal: '12' });
    assert.equal(result.lanjut, true);
    assert.deepEqual(result.body, { id_layanan: 1, id_jadwal: 12, jumlah: 1 });
});
test('Edit pemesanan menormalisasi angka dan menolak duplikat', () => {
    const valid = cek(editPemesananValidation, { id_layanan: [1, '2'], id_jadwal: '12' });
    assert.equal(valid.lanjut, true);
    assert.deepEqual(valid.body, { id_layanan: [1, 2], id_jadwal: 12 });
    assert.equal(cek(editPemesananValidation, { id_layanan: [1, '1'] }).status, 400);
});
