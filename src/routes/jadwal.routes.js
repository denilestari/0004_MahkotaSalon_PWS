const express = require('express');
const router = express.Router();

const jadwalController =
    require('../controllers/jadwal.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get(
    '/',
    jadwalController.getAll
);

router.get(
    '/:id',
    jadwalController.getById
);

module.exports = router;