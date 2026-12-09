import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { UpdateUserRequest, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/users`;

  getUsers(): Observable<User[]> {
    return this.http.get<ApiResponse<User[]>>(this.apiUrl).pipe(map((res) => res.data));
  }

  updateUser(id: string, payload: UpdateUserRequest): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.apiUrl}/${id}`, payload)
      .pipe(map((res) => res.data));
  }
}
