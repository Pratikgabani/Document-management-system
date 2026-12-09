import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;

  const mockUser: User = {
    _id: 'u1',
    name: 'Alice Dev',
    email: 'alice@example.com',
    role: 'user',
    isActive: true,
  };

  const mockAdmin: User = {
    _id: 'a1',
    name: 'System Admin',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('registers with withCredentials and sets currentUser without storing anything in localStorage', () => {
    let resolvedUser: User | undefined;
    service
      .register({ name: 'Alice Dev', email: 'alice@example.com', password: 'Password123' })
      .subscribe((user) => (resolvedUser = user));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ success: true, data: { user: mockUser } });

    expect(resolvedUser).toEqual(mockUser);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(false);
    expect(service.userRole()).toBe('user');
    expect(localStorage.length).toBe(0);
  });

  it('logs in an admin with withCredentials and exposes admin role', () => {
    service.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ success: true, data: { user: mockAdmin } });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(true);
    expect(service.userRole()).toBe('admin');
  });

  it('restores session once via GET /api/auth/me with withCredentials', () => {
    service.getCurrentUser().subscribe();
    service.getCurrentUser().subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ success: true, data: mockUser });

    expect(service.currentUser()).toEqual(mockUser);
    expect(service.sessionChecked()).toBe(true);
  });

  it('logs out via POST /api/auth/logout, clears state, and redirects to /login', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    service.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: mockUser } });

    service.logout().subscribe();
    const logoutReq = httpMock.expectOne(`${environment.apiBaseUrl}/auth/logout`);
    expect(logoutReq.request.method).toBe('POST');
    expect(logoutReq.request.withCredentials).toBe(true);
    logoutReq.flush({ success: true });

    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});
