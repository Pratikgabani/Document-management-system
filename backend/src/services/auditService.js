const mongoose = require('mongoose');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { escapeRegex, sanitizeText } = require('../utils/fileValidation');

const SENSITIVE_KEY_FRAGMENTS = [
  'password',
  'token',
  'secret',
  'cookie',
  'authorization',
  'credential',
  'apikey',
  'api_key',
  'privateurl',
  'private_url',
  'secureurl',
  'secure_url',
  'signedurl',
  'signed_url',
  'cloudinary',
];

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isSensitiveKey = (key) => {
  const normalized = String(key || '').toLowerCase();
  return SENSITIVE_KEY_FRAGMENTS.some((fragment) => normalized.includes(fragment));
};

/**
 * Recursively strips sensitive keys and bounds string length/depth on audit metadata.
 */
const sanitizeMetadataValue = (value, depth = 0) => {
  if (value === null || value === undefined) return undefined;
  if (depth > 3) return '[Truncated]';

  if (typeof value === 'string') {
    const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    return cleaned.length > 300 ? `${cleaned.slice(0, 297)}...` : cleaned;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (mongoose.Types.ObjectId && value instanceof mongoose.Types.ObjectId) {
    return value.toString();
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, 20)
      .map((item) => sanitizeMetadataValue(item, depth + 1))
      .filter((item) => item !== undefined);
  }

  if (typeof value === 'object') {
    const cleanObj = {};
    const entries = Object.entries(value).slice(0, 25);
    for (const [key, val] of entries) {
      if (isSensitiveKey(key)) {
        continue;
      }
      const sanitized = sanitizeMetadataValue(val, depth + 1);
      if (sanitized !== undefined) {
        cleanObj[key] = sanitized;
      }
    }
    return cleanObj;
  }

  return String(value).slice(0, 300);
};

const sanitizeMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }
  const sanitized = sanitizeMetadataValue(metadata, 0);
  return sanitized && typeof sanitized === 'object' ? sanitized : {};
};

const extractClientContext = (req) => {
  if (!req) {
    return { ipAddress: '', userAgent: '' };
  }

  const forwarded = req.headers && req.headers['x-forwarded-for'];
  const rawIp =
    (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
    req.ip ||
    (req.socket && req.socket.remoteAddress) ||
    '';

  const rawUa =
    (typeof req.get === 'function' ? req.get('user-agent') : req.headers && req.headers['user-agent']) ||
    '';

  return {
    ipAddress: sanitizeText(String(rawIp)).slice(0, 100),
    userAgent: sanitizeText(String(rawUa)).slice(0, 300),
  };
};

const resolveActorSnapshot = ({ actor, actorEmail, actorName, actorRole }) => {
  if (actor && actor._id) {
    const validRole = ['admin', 'user'].includes(actor.role) ? actor.role : 'user';
    return {
      user: actor._id,
      actorName: sanitizeText(actor.name || 'User').slice(0, 100) || 'User',
      actorEmail: actor.email ? sanitizeText(String(actor.email)).toLowerCase().slice(0, 150) : null,
      actorRole: validRole,
    };
  }

  const normalizedRole = AuditLog.ACTOR_ROLES.includes(actorRole) ? actorRole : 'anonymous';
  return {
    user: null,
    actorName: sanitizeText(actorName || 'Anonymous').slice(0, 100) || 'Anonymous',
    actorEmail: actorEmail ? sanitizeText(String(actorEmail)).toLowerCase().slice(0, 150) : null,
    actorRole: normalizedRole,
  };
};

/**
 * Records an immutable audit event safely without disrupting primary business flows if logging fails.
 */
const recordAuditEvent = async ({
  actor = null,
  actorName = null,
  actorEmail = null,
  actorRole = null,
  action,
  entityType,
  entityId = null,
  entityName = '',
  description,
  status = 'success',
  metadata = {},
  req = null,
}) => {
  try {
    const actorSnapshot = resolveActorSnapshot({ actor, actorEmail, actorName, actorRole });
    const { ipAddress, userAgent } = extractClientContext(req);
    const normalizedEntityId =
      entityId && mongoose.Types.ObjectId.isValid(entityId) ? entityId : null;

    const entry = await AuditLog.create({
      user: actorSnapshot.user,
      actorName: actorSnapshot.actorName,
      actorEmail: actorSnapshot.actorEmail,
      actorRole: actorSnapshot.actorRole,
      action,
      entityType,
      entityId: normalizedEntityId,
      entityName: sanitizeText(String(entityName || '')).slice(0, 200),
      description: sanitizeText(String(description || action)).slice(0, 500),
      status: AuditLog.AUDIT_STATUSES.includes(status) ? status : 'failed',
      ipAddress,
      userAgent,
      metadata: sanitizeMetadata(metadata),
    });

    return entry;
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR]', {
      action,
      entityType,
      status,
      error: err.message,
    });
    return null;
  }
};

const toAuditLogDTO = (log) => {
  const obj = typeof log.toObject === 'function' ? log.toObject() : log;
  return {
    _id: obj._id,
    user: obj.user
      ? obj.user._id
        ? {
            _id: obj.user._id,
            name: obj.user.name,
            email: obj.user.email,
            role: obj.user.role,
          }
        : obj.user
      : null,
    actorName: obj.actorName,
    actorEmail: obj.actorEmail,
    actorRole: obj.actorRole,
    action: obj.action,
    entityType: obj.entityType,
    entityId: obj.entityId || null,
    entityName: obj.entityName || '',
    description: obj.description,
    status: obj.status,
    ipAddress: obj.ipAddress || '',
    userAgent: obj.userAgent || '',
    metadata: obj.metadata || {},
    createdAt: obj.createdAt,
  };
};

const parseDateBoundary = (raw, isEndOfDay = false) => {
  const value = sanitizeText(raw);
  if (!value) return null;

  const isoString = ISO_DATE_ONLY_REGEX.test(value)
    ? `${value}T${isEndOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
    : value;

  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `Invalid date filter value: "${value}"`);
  }
  return parsed;
};

/**
 * Lists audit logs for Administrators with validated server-side filtering, search, and pagination.
 */
const listAuditLogs = async (queryParams = {}) => {
  const {
    search = '',
    action = '',
    entityType = '',
    status = '',
    user = '',
    startDate = '',
    endDate = '',
    order = 'desc',
    page = '1',
    limit = '20',
  } = queryParams;

  const filter = {};

  const trimmedSearch = sanitizeText(search);
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    filter.$or = [{ actorName: regex }, { actorEmail: regex }];
  }

  const trimmedAction = sanitizeText(action).toUpperCase();
  if (trimmedAction) {
    if (!AuditLog.AUDIT_ACTIONS.includes(trimmedAction)) {
      throw new ApiError(400, `Invalid action filter: "${trimmedAction}"`);
    }
    filter.action = trimmedAction;
  }

  const trimmedEntityType = sanitizeText(entityType).toLowerCase();
  if (trimmedEntityType) {
    if (!AuditLog.AUDIT_ENTITY_TYPES.includes(trimmedEntityType)) {
      throw new ApiError(400, `Invalid entityType filter: "${trimmedEntityType}"`);
    }
    filter.entityType = trimmedEntityType;
  }

  const trimmedStatus = sanitizeText(status).toLowerCase();
  if (trimmedStatus) {
    if (!AuditLog.AUDIT_STATUSES.includes(trimmedStatus)) {
      throw new ApiError(400, `Invalid status filter: "${trimmedStatus}"`);
    }
    filter.status = trimmedStatus;
  }

  const trimmedUser = sanitizeText(user);
  if (trimmedUser) {
    if (!mongoose.Types.ObjectId.isValid(trimmedUser)) {
      throw new ApiError(400, 'Invalid user filter ID');
    }
    filter.user = new mongoose.Types.ObjectId(trimmedUser);
  }

  const parsedStart = parseDateBoundary(startDate, false);
  const parsedEnd = parseDateBoundary(endDate, true);
  if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
    throw new ApiError(400, 'startDate cannot be later than endDate');
  }
  if (parsedStart || parsedEnd) {
    filter.createdAt = {};
    if (parsedStart) filter.createdAt.$gte = parsedStart;
    if (parsedEnd) filter.createdAt.$lte = parsedEnd;
  }

  const normalizedOrder = sanitizeText(order).toLowerCase();
  if (normalizedOrder && !['asc', 'desc'].includes(normalizedOrder)) {
    throw new ApiError(400, 'Sort order must be "desc" or "asc"');
  }
  const sortDirection = normalizedOrder === 'asc' ? 1 : -1;

  const rawPage = sanitizeText(String(page || '1'));
  const rawLimit = sanitizeText(String(limit || '20'));
  const parsedPage = Number(rawPage);
  const parsedLimit = Number(rawLimit);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    throw new ApiError(400, 'page must be a positive integer');
  }
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
    throw new ApiError(400, 'limit must be a positive integer');
  }

  const safeLimit = Math.min(100, parsedLimit);
  const skip = (parsedPage - 1) * safeLimit;

  const [logs, totalRecords] = await Promise.all([
    AuditLog.find(filter)
      .populate('user', 'name email role')
      .sort({ createdAt: sortDirection, _id: sortDirection })
      .skip(skip)
      .limit(safeLimit),
    AuditLog.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalRecords / safeLimit));

  return {
    logs: logs.map(toAuditLogDTO),
    totalRecords,
    pagination: {
      totalRecords,
      totalPages,
      currentPage: parsedPage,
      limit: safeLimit,
      hasNextPage: parsedPage < totalPages,
      hasPrevPage: parsedPage > 1,
    },
  };
};

module.exports = {
  recordAuditEvent,
  listAuditLogs,
  sanitizeMetadata,
};
