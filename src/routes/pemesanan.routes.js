const express = require('express');
const router = express.Router();

const pemesananController =
    require('../controllers/pemesanan.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

const requireRole =
    require('../middlewares/role.middleware');

const {
    pemesananValidation,
    editPemesananValidation,
    idPemesananValidation
} = require('../validations/pemesanan.validation');

router.use(
    authMiddleware,
    requireRole('pelanggan')
);

router.get(
    '/',
    pemesananController.getAll
);

router.post(
    '/',
    pemesananValidation,
    pemesananController.create
);

router.get(
    '/:id',
    idPemesananValidation,
    pemesananController.getById
);

router.put(
    '/:id',
    idPemesananValidation,
    editPemesananValidation,
    pemesananController.update
);

router.patch(
    '/:id/batal',
    idPemesananValidation,
    pemesananController.cancel
);

module.exports = router;