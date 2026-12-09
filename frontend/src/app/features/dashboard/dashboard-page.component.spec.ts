import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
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
});
