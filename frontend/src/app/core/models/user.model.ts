export type UserRole = 'admin' | 'user';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  documentCount?: number;
}

export interface AuthUserPayload {
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface UserQueryParams {
  search?: string;
  role?: UserRole | '';
  isActive?: 'true' | 'false' | '';
  page?: number;
  limit?: number;
}
