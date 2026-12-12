const express = require('express');
const router = express.Router();

const pemesananController =
    require('../controllers/pemesanan.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

const {
    pemesananValidation
} = require('../validations/pemesanan.validation');

router.use(authMiddleware);

router.get('/', pemesananController.getAll);

router.post(
    '/',
    pemesananValidation,
    pemesananController.create
);

router.get('/:kode', pemesananController.getByKode);

router.patch(
    '/:kode/batal',
    pemesananController.cancel
);

module.exports = router;