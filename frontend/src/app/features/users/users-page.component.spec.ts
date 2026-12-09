import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { UsersPageComponent } from './users-page.component';

describe('UsersPageComponent (Admin User Management)', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;

  const admin: User = {
    _id: 'a1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
  };

  const regular: User = {
    _id: 'u1',
    name: 'Bob Member',
    email: 'bob@example.com',
    role: 'user',
    isActive: true,
    createdAt: '2026-12-09T09:00:00.000Z',
    documentCount: 3,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsersPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads users and calls PATCH /api/users/:id/status after confirmation', () => {
    authService.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: admin } });

    const fixture = TestBed.createComponent(UsersPageComponent);
    fixture.detectChanges();

    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/users`)
      .flush({
        success: true,
        data: [admin, regular],
        pagination: {
          totalRecords: 2,
          totalPages: 1,
          currentPage: 1,
          limit: 20,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect(cmp.isSelf(admin)).toBe(true);
    expect(cmp.isSelf(regular)).toBe(false);

    cmp.promptStatusToggle(regular);
    expect(cmp.pendingAction()?.nextActive).toBe(false);

    cmp.confirmAction();
    const patchReq = httpMock.expectOne(`${environment.apiBaseUrl}/users/u1/status`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ isActive: false });
    patchReq.flush({ success: true, data: { ...regular, isActive: false } });

    // Reload after update
    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/users`)
      .flush({
        success: true,
        data: [admin, { ...regular, isActive: false }],
        pagination: {
          totalRecords: 2,
          totalPages: 1,
          currentPage: 1,
          limit: 20,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
  });
});
