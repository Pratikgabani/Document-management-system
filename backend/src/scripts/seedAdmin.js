const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const User = require('../models/User');

/**
 * Seeds a default Admin account using environment variables only.
 * Never hardcode credentials in source code.
 * Usage: npm run seed:admin
 */
const seedAdmin = async () => {
  const adminName = (process.env.ADMIN_NAME || '').trim();
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error(
      'Missing required environment variables: ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.'
    );
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  await connectDB();

  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    if (existing.role !== 'admin' || !existing.isActive) {
      existing.role = 'admin';
      existing.isActive = true;
      await existing.save();
      console.log(`Updated existing account (${adminEmail}) to active admin.`);
    } else {
      console.log(`Admin account (${adminEmail}) already exists. No changes made.`);
    }
    return;
  }

  await User.create({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    isActive: true,
  });

  console.log(`Default admin account created for ${adminEmail}`);
};

seedAdmin()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Admin seed failed:', err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
