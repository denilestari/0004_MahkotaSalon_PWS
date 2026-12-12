const express = require('express');
const router = express.Router();

const keranjangController =
    require('../controllers/keranjang.controller');

const authMiddleware =
    require('../middlewares/auth.middleware');

router.use(authMiddleware);

router.get('/', keranjangController.getAll);

router.post('/', keranjangController.add);

router.delete('/', keranjangController.clear);

router.delete('/:id', keranjangController.remove);

module.exports = router;