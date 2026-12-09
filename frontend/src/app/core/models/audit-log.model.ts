export type AuditActorRole = 'admin' | 'user' | 'anonymous';
export type AuditEntityType = 'document' | 'category' | 'user' | 'authentication';
export type AuditStatus = 'success' | 'failed';

export type AuditAction =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT_SUCCESS'
  | 'REGISTER_SUCCESS'
  | 'SUSPICIOUS_AUTH'
  | 'DOCUMENT_UPLOAD'
  | 'DOCUMENT_DOWNLOAD'
  | 'DOCUMENT_DELETE'
  | 'DOCUMENT_UPDATE'
  | 'DOCUMENT_CATEGORY_CHANGE'
  | 'CATEGORY_CREATE'
  | 'CATEGORY_UPDATE'
  | 'CATEGORY_DELETE'
  | 'USER_ACTIVATE'
  | 'USER_DEACTIVATE'
  | 'USER_ROLE_CHANGE'
  | 'USER_UPDATE';

export interface AuditLogUserRef {
  _id: string;
  name?: string;
  email?: string;
  role?: 'admin' | 'user';
}

export interface AuditLogItem {
  _id: string;
  user: AuditLogUserRef | string | null;
  actorName: string;
  actorEmail: string | null;
  actorRole: AuditActorRole;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string | null;
  entityName: string;
  description: string;
  status: AuditStatus;
  ipAddress: string;
  userAgent: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLogQueryParams {
  search?: string;
  action?: AuditAction | '';
  entityType?: AuditEntityType | '';
  status?: AuditStatus | '';
  user?: string;
  startDate?: string;
  endDate?: string;
  order?: 'desc' | 'asc';
  page?: number;
  limit?: number;
}

export const AUDIT_ACTION_OPTIONS: { value: AuditAction; label: string }[] = [
  { value: 'LOGIN_SUCCESS', label: 'Signed In' },
  { value: 'LOGIN_FAILED', label: 'Failed Sign In' },
  { value: 'LOGOUT_SUCCESS', label: 'Signed Out' },
  { value: 'REGISTER_SUCCESS', label: 'Account Registered' },
  { value: 'SUSPICIOUS_AUTH', label: 'Security Alert' },
  { value: 'DOCUMENT_UPLOAD', label: 'Document Uploaded' },
  { value: 'DOCUMENT_DOWNLOAD', label: 'Document Downloaded' },
  { value: 'DOCUMENT_DELETE', label: 'Document Deleted' },
  { value: 'DOCUMENT_UPDATE', label: 'Document Updated' },
  { value: 'DOCUMENT_CATEGORY_CHANGE', label: 'Document Recategorized' },
  { value: 'CATEGORY_CREATE', label: 'Category Created' },
  { value: 'CATEGORY_UPDATE', label: 'Category Updated' },
  { value: 'CATEGORY_DELETE', label: 'Category Deleted' },
  { value: 'USER_ACTIVATE', label: 'User Activated' },
  { value: 'USER_DEACTIVATE', label: 'User Deactivated' },
  { value: 'USER_ROLE_CHANGE', label: 'User Role Changed' },
  { value: 'USER_UPDATE', label: 'User Updated' },
];

export const AUDIT_ENTITY_OPTIONS: { value: AuditEntityType; label: string }[] = [
  { value: 'authentication', label: 'Authentication' },
  { value: 'document', label: 'Document' },
  { value: 'category', label: 'Category' },
  { value: 'user', label: 'User' },
];

export const getAuditActionLabel = (action: string): string => {
  const found = AUDIT_ACTION_OPTIONS.find((item) => item.value === action);
  return found ? found.label : action.replace(/_/g, ' ');
};

export const getAuditEntityLabel = (entityType: string): string => {
  const found = AUDIT_ENTITY_OPTIONS.find((item) => item.value === entityType);
  return found ? found.label : entityType;
};
