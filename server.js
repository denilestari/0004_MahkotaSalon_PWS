require('dotenv').config();

const app = require('./src');
const { connectDB } = require('./src/config/database');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        if (!process.env.ACCESS_TOKEN_SECRET ||
            !process.env.REFRESH_TOKEN_SECRET) {
            throw new Error('JWT secret belum dikonfigurasi');
        }

        await connectDB();

        app.listen(PORT, '0.0.0.0', () => {
            console.log('================================');
            console.log('MahkotaSalon Backend');
            console.log(`Server running on port ${PORT}`);
            console.log(`http://localhost:${PORT}`);
            console.log('================================');
        });

    } catch (error) {
        console.error('Server gagal dijalankan:', error.message);
        process.exit(1);
    }
};

startServer();