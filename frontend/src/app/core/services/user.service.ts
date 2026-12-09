import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginatedApiResponse } from '../models/api.model';
import { User, UserQueryParams, UserRole } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/users`;

  getUsers(query: UserQueryParams = {}): Observable<PaginatedApiResponse<User>> {
    let params = new HttpParams();
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.role) params = params.set('role', query.role);
    if (query.isActive) params = params.set('isActive', query.isActive);
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));

    return this.http.get<PaginatedApiResponse<User>>(this.apiUrl, { params });
  }

  getUserById(id: string): Observable<User> {
    return this.http.get<ApiResponse<User>>(`${this.apiUrl}/${id}`).pipe(map((res) => res.data));
  }

  updateUserStatus(id: string, isActive: boolean): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.apiUrl}/${id}/status`, { isActive })
      .pipe(map((res) => res.data));
  }

  updateUserRole(id: string, role: UserRole): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.apiUrl}/${id}/role`, { role })
      .pipe(map((res) => res.data));
  }
}
