const dns = require('dns');
const mongoose = require('mongoose');
const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  { name: 'Contracts', description: 'Legal agreements, NDAs, and vendor contracts' },
  { name: 'Invoices', description: 'Billing statements, receipts, and payment records' },
  { name: 'Reports', description: 'Financial, operational, and analytical reports' },
  { name: 'HR', description: 'Employee records, policies, and onboarding documents' },
  { name: 'Other', description: 'General and uncategorized documents' },
];

/**
 * Seeds default categories only when the Categories collection is empty.
 */
const seedDefaultCategories = async () => {
  const existingCount = await Category.countDocuments();
  if (existingCount === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES, { ordered: false });
    console.log('Seeded default categories:', DEFAULT_CATEGORIES.map((c) => c.name).join(', '));
  }
};

/**
 * Connects to MongoDB Atlas using MONGODB_URI and seeds default categories.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  // On Windows, Node.js c-ares DNS can fall back to 127.0.0.1 and fail SRV lookups for mongodb+srv://
  if (uri.startsWith('mongodb+srv://')) {
    const currentDns = dns.getServers();
    if (currentDns.length === 0 || currentDns.every((s) => s === '127.0.0.1' || s === '::1')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  await seedDefaultCategories();

  return conn;
};

module.exports = connectDB;
