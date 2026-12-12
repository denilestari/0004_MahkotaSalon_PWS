const express = require('express');
const router = express.Router();

const jadwalController =
    require('../controllers/jadwal.controller');

router.get('/', jadwalController.getAll);

router.get('/:id', jadwalController.getById);

module.exports = router;