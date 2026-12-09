const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app = require('./src/app');
const connectDB = require('./src/config/database');
const { verifyCloudinaryConnection } = require('./src/config/cloudinary');
const { validateAuthConfig } = require('./src/config/auth');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateAuthConfig();
    await connectDB();
    await verifyCloudinaryConnection();

    const server = app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });

    process.on('unhandledRejection', (err) => {
      console.error('Unhandled Promise Rejection:', err);
      server.close(() => process.exit(1));
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
