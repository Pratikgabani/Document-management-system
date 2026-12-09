import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { AuthUserPayload, LoginRequest, RegisterRequest, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;

  private readonly _currentUser = signal<User | null>(null);
  private readonly _sessionChecked = signal<boolean>(false);
  private inFlightMe$: Observable<User> | null = null;

  readonly currentUser = this._currentUser.asReadonly();
  readonly sessionChecked = this._sessionChecked.asReadonly();
  readonly isAuthenticated = computed(() => !!this._currentUser());
  readonly userRole = computed(() => this._currentUser()?.role ?? null);
  readonly isAdmin = computed(() => this._currentUser()?.role === 'admin');

  register(payload: RegisterRequest): Observable<User> {
    return this.http
      .post<ApiResponse<AuthUserPayload>>(`${this.apiUrl}/register`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((res) => {
          this._currentUser.set(res.data.user);
          this._sessionChecked.set(true);
        }),
        map((res) => res.data.user)
      );
  }

  login(payload: LoginRequest): Observable<User> {
    return this.http
      .post<ApiResponse<AuthUserPayload>>(`${this.apiUrl}/login`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((res) => {
          this._currentUser.set(res.data.user);
          this._sessionChecked.set(true);
        }),
        map((res) => res.data.user)
      );
  }

  logout(): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(`${this.apiUrl}/logout`, {}, { withCredentials: true })
      .pipe(
        catchError(() => of(null)),
        finalize(() => {
          this.clearSession();
          this.router.navigate(['/login']);
        }),
        map(() => undefined)
      );
  }

  getCurrentUser(forceRefresh = false): Observable<User> {
    const existing = this._currentUser();
    if (existing && !forceRefresh) {
      return of(existing);
    }

    if (this.inFlightMe$) {
      return this.inFlightMe$;
    }

    this.inFlightMe$ = this.http
      .get<ApiResponse<User>>(`${this.apiUrl}/me`, { withCredentials: true })
      .pipe(
        tap({
          next: (res) => {
            this._currentUser.set(res.data);
            this._sessionChecked.set(true);
          },
          error: () => {
            this._currentUser.set(null);
            this._sessionChecked.set(true);
          },
        }),
        map((res) => res.data),
        finalize(() => {
          this.inFlightMe$ = null;
        }),
        shareReplay(1)
      );

    return this.inFlightMe$;
  }

  clearSession(): void {
    this._currentUser.set(null);
    this._sessionChecked.set(true);
    this.inFlightMe$ = null;
  }
}
