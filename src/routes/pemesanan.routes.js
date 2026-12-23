const express = require('express');
const router = express.Router();

const pemesananController =
    require('../controllers/pemesanan.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

const requireRole =
    require('../middlewares/role.middleware');

const {
    createPemesananValidation,
    cariPemesananValidation,
    editPemesananValidation,
    idPemesananValidation
} = require('../validations/pemesanan.validation');

router.use(
    authMiddleware,
    requireRole('pelanggan')
);

router.get(
    '/',
    cariPemesananValidation,
    pemesananController.getAll
);

router.post(
    '/',
    createPemesananValidation,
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

router.delete('/:id', idPemesananValidation, pemesananController.remove);

router.patch(
    '/:id/batal',
    idPemesananValidation,
    pemesananController.cancel
);

module.exports = router;