const authService = require('../services/auth.service');

const authController = {

    async register(req, res) {
        try {
            const result = await authService.register(req.body);

            return res.status(201).json(result);

        } catch (error) {
            console.error(error.message);

            if (error.code === '23505' ||
                error.message === 'Email sudah terdaftar' ||
                error.message === 'Username sudah digunakan') {
                return res.status(409).json({
                    message: 'Email atau username sudah digunakan'
                });
            }

            return res.status(500).json({
                message: 'Registrasi gagal'
            });
        }
    },

    async login(req, res) {
        try {
            const result = await authService.login(req.body);

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            if (error.message === 'Email atau password salah') {
                return res.status(401).json({
                    message: error.message
                });
            }

            return res.status(500).json({
                message: 'Login gagal'
            });
        }
    },

    async refresh(req, res) {
        try {
            const { refresh_token } = req.body;

            const result = await authService.refresh(
                refresh_token
            );

            return res.status(200).json(result);

        } catch (error) {
            return res.status(401).json({
                message: 'Refresh token tidak valid atau kedaluwarsa'
            });
        }
    },

    async logout(req, res) {
        try {
            const { refresh_token } = req.body;

            if (!refresh_token) {
                return res.status(400).json({
                    message: 'Refresh token wajib diisi'
                });
            }

            const result = await authService.logout(
                refresh_token
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error(error.message);

            return res.status(500).json({
                message: 'Logout gagal'
            });
        }
    }
};

module.exports = authController;