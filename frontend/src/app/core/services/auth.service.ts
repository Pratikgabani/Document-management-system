import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { AuthPayload, LoginRequest, RegisterRequest, User } from '../models/user.model';

const TOKEN_STORAGE_KEY = 'dms_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;

  private readonly _currentUser = signal<User | null>(null);
  private readonly _token = signal<string | null>(this.readStoredToken());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token() && !!this._currentUser());
  readonly isAdmin = computed(() => this._currentUser()?.role === 'admin');

  getToken(): string | null {
    return this._token();
  }

  register(payload: RegisterRequest): Observable<User> {
    return this.http.post<ApiResponse<AuthPayload>>(`${this.apiUrl}/register`, payload).pipe(
      tap((res) => this.setSession(res.data)),
      map((res) => res.data.user)
    );
  }

  login(payload: LoginRequest): Observable<User> {
    return this.http.post<ApiResponse<AuthPayload>>(`${this.apiUrl}/login`, payload).pipe(
      tap((res) => this.setSession(res.data)),
      map((res) => res.data.user)
    );
  }

  logout(): Observable<void> {
    const token = this._token();
    if (!token) {
      this.clearSession();
      this.router.navigate(['/login']);
      return of(undefined);
    }

    return this.http.post<ApiResponse<unknown>>(`${this.apiUrl}/logout`, {}).pipe(
      catchError(() => of(null)),
      finalize(() => {
        this.clearSession();
        this.router.navigate(['/login']);
      }),
      map(() => undefined)
    );
  }

  fetchCurrentUser(): Observable<User> {
    return this.http.get<ApiResponse<User>>(`${this.apiUrl}/me`).pipe(
      tap((res) => this._currentUser.set(res.data)),
      map((res) => res.data)
    );
  }

  clearSession(): void {
    this._token.set(null);
    this._currentUser.set(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {}
  }

  private setSession(payload: AuthPayload): void {
    this._token.set(payload.token);
    this._currentUser.set(payload.user);
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, payload.token);
    } catch {}
  }

  private readStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }
}
