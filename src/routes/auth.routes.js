const express = require('express');
const router = express.Router();

const authController = require('../controllers/auth.controller');

const {
    registerValidation,
    loginValidation,
    refreshValidation
} = require('../validations/auth.validation');

router.post(
    '/register',
    registerValidation,
    authController.register
);

router.post(
    '/login',
    loginValidation,
    authController.login
);

router.post(
    '/refresh',
    refreshValidation,
    authController.refresh
);

router.post(
    '/logout',
    refreshValidation,
    authController.logout
);

module.exports = router;