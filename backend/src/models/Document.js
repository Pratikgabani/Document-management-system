const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Document name is required'],
      trim: true,
      maxlength: [150, 'Document name cannot exceed 150 characters'],
    },
    originalFileName: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    fileType: {
      type: String,
      required: [true, 'File type is required'],
      trim: true,
      uppercase: true,
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
      trim: true,
      lowercase: true,
    },
    fileSize: {
      type: Number,
      required: [true, 'File size is required'],
      min: [1, 'File size must be greater than 0 bytes'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader reference is required'],
      index: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    checksum: {
      type: String,
      required: [true, 'SHA-256 checksum is required'],
      unique: true,
    },
    cloudinaryPublicId: {
      type: String,
      required: [true, 'Cloudinary public ID is required'],
    },
    cloudinaryAssetId: {
      type: String,
      required: [true, 'Cloudinary asset ID is required'],
    },
    cloudinaryResourceType: {
      type: String,
      required: [true, 'Cloudinary resource type is required'],
      default: 'raw',
    },
    cloudinaryDeliveryType: {
      type: String,
      required: [true, 'Cloudinary delivery type is required'],
      default: 'authenticated',
    },
    cloudinaryFormat: {
      type: String,
      default: '',
    },
    secureUrl: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

documentSchema.index({ uploadedAt: -1 });
documentSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Document', documentSchema);
