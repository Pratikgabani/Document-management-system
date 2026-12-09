import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sets withCredentials: true on API requests', () => {
    http.get(`${environment.apiBaseUrl}/documents`).subscribe();
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/documents`);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ success: true, data: [] });
  });

  it('clears session and redirects to /login on 401 from non-auth API endpoints', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const clearSpy = vi.spyOn(authService, 'clearSession');

    http.get(`${environment.apiBaseUrl}/documents`).subscribe({ error: () => {} });
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/documents`);
    req.flush({ success: false, message: 'Session expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(clearSpy).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });

  it('does not redirect on 401 from /api/auth/me (guard handles redirect without loops)', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get(`${environment.apiBaseUrl}/auth/me`).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/me`)
      .flush({ success: false, message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(navSpy).not.toHaveBeenCalled();
  });

  it('clears session and redirects when account is deactivated (403 deactivated)', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const clearSpy = vi.spyOn(authService, 'clearSession');

    http.get(`${environment.apiBaseUrl}/documents`).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents`)
      .flush(
        { success: false, message: 'Your account is deactivated. Contact an administrator.' },
        { status: 403, statusText: 'Forbidden' }
      );

    expect(clearSpy).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});
