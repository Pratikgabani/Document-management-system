import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  const adminUser: User = {
    _id: 'a1',
    name: 'Admin Tester',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders live dashboard stats, recent documents, and category distribution from API', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/dashboard/stats`);
    req.flush({
      success: true,
      data: {
        totalDocuments: 14,
        documentsThisMonth: 5,
        totalCategories: 5,
        totalStorageUsed: 2048,
        recentlyUploadedDocuments: [
          {
            _id: 'd1',
            name: 'Annual Report',
            originalFileName: 'annual.pdf',
            fileType: 'PDF',
            mimeType: 'application/pdf',
            fileSize: 2048,
            category: { _id: 'c1', name: 'Reports' },
            description: '2026 Report',
            uploadedBy: { _id: 'u1', name: 'Alice', email: 'alice@example.com' },
            uploadedAt: '2026-12-09T10:00:00.000Z',
            checksum: 'abc',
            previewable: true,
          },
        ],
        categoryDistribution: [{ _id: 'c1', name: 'Reports', count: 14, totalSize: 2048 }],
      },
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('14');
    expect(text).toContain('2.0 KB');
    expect(text).toContain('Annual Report');
    expect(text).toContain('Reports');
  });

  it('renders error state when stats request fails', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/dashboard/stats`)
      .flush({ success: false, message: 'Database unavailable' }, { status: 503, statusText: 'Error' });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Database unavailable');
  });

  it('renders Category Distribution breakdown rows cleanly without the segmented summary bar', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/dashboard/stats`).flush({
      success: true,
      data: {
        totalDocuments: 10,
        documentsThisMonth: 4,
        totalCategories: 4,
        totalStorageUsed: 4096,
        recentlyUploadedDocuments: [],
        categoryDistribution: [
          { _id: 'c1', name: 'Contracts', count: 4, totalSize: 1024 },
          { _id: 'c2', name: 'Finance', count: 3, totalSize: 1024 },
          { _id: 'c3', name: 'Operations', count: 2, totalSize: 1024 },
          { _id: 'c4', name: 'HR', count: 1, totalSize: 1024 },
        ],
      },
    });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[aria-label="Category share distribution bar"]')).toBeNull();
    expect(root.textContent).toContain('Category Distribution');
    expect(root.textContent).toContain('Contracts');
    expect(root.textContent).toContain('40%');
  });

  it('loads latest 5 audit logs in Recent Activity card for Admin users only', () => {
    authService.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: adminUser } });

    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiBaseUrl}/dashboard/stats`).flush({
      success: true,
      data: {
        totalDocuments: 2,
        documentsThisMonth: 1,
        totalCategories: 1,
        totalStorageUsed: 1024,
        recentlyUploadedDocuments: [],
        categoryDistribution: [{ _id: 'c1', name: 'Contracts', count: 2, totalSize: 1024 }],
      },
    });

    const auditReq = httpMock.expectOne(
      (r) => r.url === `${environment.apiBaseUrl}/audit-logs`
    );
    expect(auditReq.request.params.get('limit')).toBe('5');
    expect(auditReq.request.params.get('page')).toBe('1');
    auditReq.flush({
      success: true,
      data: [
        {
          _id: 'log-1',
          user: { _id: 'a1', name: 'Admin Tester', email: 'admin@example.com', role: 'admin' },
          actorName: 'Admin Tester',
          actorEmail: 'admin@example.com',
          actorRole: 'admin',
          action: 'CATEGORY_CREATE',
          entityType: 'category',
          entityId: 'c1',
          entityName: 'Contracts',
          description: 'Created category "Contracts"',
          status: 'success',
          ipAddress: '127.0.0.1',
          userAgent: 'Chrome',
          metadata: {},
          createdAt: '2026-12-09T12:00:00.000Z',
        },
      ],
      totalRecords: 1,
      pagination: {
        totalRecords: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 5,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Recent Activity');
    expect(text).toContain('Category Created');
    expect(text).toContain('View all activity');
  });
});
