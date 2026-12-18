const express = require('express');
const router = express.Router();

const jadwalController =
    require('../controllers/jadwal.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

const requireRole =
    require('../middlewares/role.middleware');

const {
    tanggalValidation,
    jadwalIdValidation
} = require('../validations/jadwal.validation');

router.use(
    authMiddleware,
    requireRole('pelanggan')
);

router.get(
    '/',
    tanggalValidation,
    jadwalController.getAll
);

router.get(
    '/:id',
    jadwalIdValidation,
    jadwalController.getById
);

module.exports = router;