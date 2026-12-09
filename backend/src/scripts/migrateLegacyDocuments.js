const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const Document = require('../models/Document');
const User = require('../models/User');

/**
 * Safely migrates legacy Document records whose `uploadedBy` field is stored as a string
 * (or missing) to reference a valid User ObjectId, and synchronizes Document indexes.
 *
 * Idempotent & non-destructive:
 * - Preserves all document metadata and Cloudinary identifiers.
 * - Stores original string uploader in `legacyUploadedBy` for auditability.
 * - Attempts case-insensitive email/name match first; falls back to the seeded active Admin.
 *
 * Usage: npm run migrate:documents
 */
const resolveFallbackAdmin = async () => {
  const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (envAdminEmail) {
    const configuredAdmin = await User.findOne({
      email: envAdminEmail,
      role: 'admin',
      isActive: true,
    });
    if (configuredAdmin) return configuredAdmin;
  }

  return User.findOne({ role: 'admin', isActive: true }).sort({ createdAt: 1 });
};

const findUserForLegacyString = async (legacyValue, fallbackAdmin) => {
  const cleaned = typeof legacyValue === 'string' ? legacyValue.trim() : '';
  if (!cleaned) {
    return fallbackAdmin;
  }

  const lower = cleaned.toLowerCase();
  if (lower === 'admin' || lower === 'system administrator') {
    return fallbackAdmin;
  }

  const exactEmailMatch = await User.findOne({ email: lower });
  if (exactEmailMatch) return exactEmailMatch;

  const escaped = cleaned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactNameMatch = await User.findOne({
    name: { $regex: new RegExp(`^${escaped}$`, 'i') },
  });
  if (exactNameMatch) return exactNameMatch;

  return fallbackAdmin;
};

const syncLegacyDocumentIndexes = async (documentsCollection) => {
  const existingIndexes = await documentsCollection.indexes();
  const staleIndexNames = ['uploadedAt_1', 'name_text_description_text_uploadedBy_text'];

  for (const idx of existingIndexes) {
    if (staleIndexNames.includes(idx.name)) {
      await documentsCollection.dropIndex(idx.name);
      console.log(`Dropped stale index "${idx.name}" on documents collection.`);
    }
  }

  await Document.syncIndexes();
  console.log('Synchronized Document collection indexes.');
};

const migrateLegacyDocuments = async () => {
  await connectDB();

  const db = mongoose.connection.db;
  const documentsCollection = db.collection('documents');

  await syncLegacyDocumentIndexes(documentsCollection);

  const rawDocs = await documentsCollection
    .find({}, { projection: { _id: 1, name: 1, uploadedBy: 1, uploadedAt: 1, createdAt: 1, updatedAt: 1 } })
    .toArray();

  const isBsonObjectId = (val) =>
    Boolean(
      val &&
        (val instanceof mongoose.Types.ObjectId ||
          val._bsontype === 'ObjectId' ||
          val._bsontype === 'ObjectID')
    );

  const legacyDocs = rawDocs.filter(
    (doc) => !isBsonObjectId(doc.uploadedBy)
  );

  if (legacyDocs.length === 0) {
    console.log(`Scanned ${rawDocs.length} document(s). No legacy string uploadedBy records found.`);
    return { scanned: rawDocs.length, migrated: 0 };
  }

  const fallbackAdmin = await resolveFallbackAdmin();
  if (!fallbackAdmin) {
    throw new Error(
      'Cannot migrate legacy documents: no active Admin account exists. Run "npm run seed:admin" first.'
    );
  }

  let migratedCount = 0;

  for (const rawDoc of legacyDocs) {
    const targetUser = await findUserForLegacyString(rawDoc.uploadedBy, fallbackAdmin);
    const updateFields = {
      uploadedBy: targetUser._id,
      ...(typeof rawDoc.uploadedBy === 'string' && { legacyUploadedBy: rawDoc.uploadedBy }),
      ...(!rawDoc.createdAt && { createdAt: rawDoc.uploadedAt || new Date() }),
      ...(!rawDoc.updatedAt && { updatedAt: rawDoc.uploadedAt || new Date() }),
    };

    await documentsCollection.updateOne({ _id: rawDoc._id }, { $set: updateFields });
    migratedCount += 1;
    console.log(
      `Migrated document "${rawDoc.name}" (${rawDoc._id}) -> User ${targetUser.email} (${targetUser._id})`
    );
  }

  console.log(`Migration complete: ${migratedCount}/${rawDocs.length} document(s) migrated.`);
  return { scanned: rawDocs.length, migrated: migratedCount };
};

if (require.main === module) {
  migrateLegacyDocuments()
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Document migration failed:', err.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migrateLegacyDocuments };
