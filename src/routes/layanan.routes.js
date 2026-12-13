const express = require('express');
const router = express.Router();

const layananController =
    require('../controllers/layanan.controller');

const {
    layananIdValidation,
    pencarianLayananValidation
} = require('../validations/layanan.validation');

router.get(
    '/',
    pencarianLayananValidation,
    layananController.getAll
);

router.get(
    '/:id',
    layananIdValidation,
    layananController.getById
);

module.exports = router;