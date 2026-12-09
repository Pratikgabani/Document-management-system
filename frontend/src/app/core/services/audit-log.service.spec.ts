import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuditLogService } from './audit-log.service';

describe('AuditLogService', () => {
  let service: AuditLogService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuditLogService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests paginated, filtered audit logs from GET /api/audit-logs with credentials', () => {
    service
      .getAuditLogs({
        search: 'alice@example.com',
        action: 'DOCUMENT_UPLOAD',
        entityType: 'document',
        status: 'success',
        startDate: '2026-12-01',
        endDate: '2026-12-10',
        order: 'desc',
        page: 2,
        limit: 50,
      })
      .subscribe((res) => {
        expect(res.success).toBe(true);
        expect(res.totalRecords).toBe(1);
        expect(res.data.length).toBe(1);
      });

    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/audit-logs`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.params.get('search')).toBe('alice@example.com');
    expect(req.request.params.get('action')).toBe('DOCUMENT_UPLOAD');
    expect(req.request.params.get('entityType')).toBe('document');
    expect(req.request.params.get('status')).toBe('success');
    expect(req.request.params.get('startDate')).toBe('2026-12-01');
    expect(req.request.params.get('endDate')).toBe('2026-12-10');
    expect(req.request.params.get('order')).toBe('desc');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('limit')).toBe('50');

    req.flush({
      success: true,
      data: [{ _id: 'log-1', action: 'DOCUMENT_UPLOAD', status: 'success' }],
      totalRecords: 1,
      pagination: {
        totalRecords: 1,
        totalPages: 1,
        currentPage: 2,
        limit: 50,
        hasNextPage: false,
        hasPrevPage: true,
      },
    });
  });
});
