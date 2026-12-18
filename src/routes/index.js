const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const layananRoutes = require('./layanan.routes');
const jadwalRoutes = require('./jadwal.routes');
const keranjangRoutes = require('./keranjang.routes');
const pemesananRoutes = require('./pemesanan.routes');

const authMiddleware =
    require('../middlewares/auth.middleware');

const requireRole =
    require('../middlewares/role.middleware');

const pemesananController =
    require('../controllers/pemesanan.controller');

const {
    kodePemesananValidation
} = require('../validations/pemesanan.validation');

router.use('/', authRoutes);
router.use('/layanan', layananRoutes);
router.use('/jadwal', jadwalRoutes);
router.use('/keranjang', keranjangRoutes);
router.use('/pemesanan', pemesananRoutes);

router.get(
    '/status/:kode',
    authMiddleware,
    requireRole('pelanggan'),
    kodePemesananValidation,
    pemesananController.getByKode
);

router.get(
    '/riwayat',
    authMiddleware,
    requireRole('pelanggan'),
    pemesananController.getAll
);

module.exports = router;