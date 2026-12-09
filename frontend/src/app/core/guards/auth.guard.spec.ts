import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { adminGuard, authGuard, guestGuard } from './auth.guard';

describe('Auth Guards', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = {} as RouterStateSnapshot;

  const regularUser: User = {
    _id: 'u1',
    name: 'Regular User',
    email: 'user@example.com',
    role: 'user',
    isActive: true,
  };

  const adminUser: User = {
    _id: 'a1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  const resolveGuard = async (result: unknown) =>
    isObservable(result) ? firstValueFrom(result) : result;

  it('authGuard restores user session via /api/auth/me on page reload', async () => {
    const promise = resolveGuard(TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState)));
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/me`)
      .flush({ success: true, data: regularUser });

    expect(await promise).toBe(true);
  });

  it('authGuard redirects unauthenticated users to /login', async () => {
    const promise = resolveGuard(TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState)));
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/me`)
      .flush({ success: false }, { status: 401, statusText: 'Unauthorized' });

    const outcome = await promise;
    expect(outcome instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(outcome as UrlTree)).toBe('/login');
  });

  it('guestGuard redirects authenticated users away from /login to /dashboard', async () => {
    authService.login({ email: 'user@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: regularUser } });

    const outcome = await resolveGuard(
      TestBed.runInInjectionContext(() => guestGuard(dummyRoute, dummyState))
    );
    expect(outcome instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(outcome as UrlTree)).toBe('/dashboard');
  });

  it('adminGuard blocks regular users and allows admins', async () => {
    authService.login({ email: 'user@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: regularUser } });

    const denied = await resolveGuard(
      TestBed.runInInjectionContext(() => adminGuard(dummyRoute, dummyState))
    );
    expect(denied instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(denied as UrlTree)).toBe('/dashboard');

    authService.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: adminUser } });

    const allowed = await resolveGuard(
      TestBed.runInInjectionContext(() => adminGuard(dummyRoute, dummyState))
    );
    expect(allowed).toBe(true);
  });
});
