const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const ACTOR_ROLES = ['admin', 'user', 'anonymous'];
const AUDIT_ENTITY_TYPES = ['document', 'category', 'user', 'authentication'];
const AUDIT_STATUSES = ['success', 'failed'];
const AUDIT_ACTIONS = [
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'LOGOUT_SUCCESS',
  'REGISTER_SUCCESS',
  'SUSPICIOUS_AUTH',
  'DOCUMENT_UPLOAD',
  'DOCUMENT_DOWNLOAD',
  'DOCUMENT_DELETE',
  'DOCUMENT_UPDATE',
  'DOCUMENT_CATEGORY_CHANGE',
  'CATEGORY_CREATE',
  'CATEGORY_UPDATE',
  'CATEGORY_DELETE',
  'USER_ACTIVATE',
  'USER_DEACTIVATE',
  'USER_ROLE_CHANGE',
  'USER_UPDATE',
];

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    actorName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Anonymous',
    },
    actorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 150,
      default: null,
    },
    actorRole: {
      type: String,
      enum: {
        values: ACTOR_ROLES,
        message: 'Actor role must be admin, user, or anonymous',
      },
      default: 'anonymous',
    },
    action: {
      type: String,
      required: [true, 'Audit action is required'],
      enum: {
        values: AUDIT_ACTIONS,
        message: 'Invalid audit action',
      },
      index: true,
    },
    entityType: {
      type: String,
      required: [true, 'Entity type is required'],
      enum: {
        values: AUDIT_ENTITY_TYPES,
        message: 'Entity type must be document, category, user, or authentication',
      },
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    entityName: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Audit description is required'],
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      required: [true, 'Audit status is required'],
      enum: {
        values: AUDIT_STATUSES,
        message: 'Status must be success or failed',
      },
      index: true,
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
      index: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

// Enforce application-level immutability on persisted audit records
auditLogSchema.pre('save', async function () {
  if (!this.isNew) {
    throw new ApiError(403, 'Audit logs are immutable and cannot be modified');
  }
});

const IMMUTABLE_OPERATIONS = [
  'updateOne',
  'updateMany',
  'replaceOne',
  'findOneAndUpdate',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
];

for (const hook of IMMUTABLE_OPERATIONS) {
  auditLogSchema.pre(hook, async function () {
    throw new ApiError(403, 'Audit logs are immutable and cannot be modified or deleted');
  });
}

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
AuditLog.ACTOR_ROLES = ACTOR_ROLES;
AuditLog.AUDIT_ENTITY_TYPES = AUDIT_ENTITY_TYPES;
AuditLog.AUDIT_STATUSES = AUDIT_STATUSES;
AuditLog.AUDIT_ACTIONS = AUDIT_ACTIONS;

module.exports = AuditLog;
