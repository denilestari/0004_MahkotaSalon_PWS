const express = require('express');
const router = express.Router();

const keranjangController =
    require('../controllers/keranjang.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

const requireRole =
    require('../middlewares/role.middleware');

const {
    tambahKeranjangValidation,
    keranjangIdValidation
} = require('../validations/keranjang.validation');

router.use(
    authMiddleware,
    requireRole('pelanggan')
);

router.get(
    '/',
    keranjangController.getAll
);

router.post(
    '/',
    tambahKeranjangValidation,
    keranjangController.add
);

router.delete(
    '/',
    keranjangController.clear
);

router.delete(
    '/:id',
    keranjangIdValidation,
    keranjangController.remove
);

module.exports = router;