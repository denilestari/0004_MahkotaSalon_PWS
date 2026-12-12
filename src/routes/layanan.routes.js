const express = require('express');
const router = express.Router();

const layananController =
    require('../controllers/layanan.controller');

router.get('/', layananController.getAll);

router.get('/:id', layananController.getById);

module.exports = router;