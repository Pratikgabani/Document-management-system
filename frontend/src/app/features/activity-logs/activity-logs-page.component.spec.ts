import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuditLogItem } from '../../core/models/audit-log.model';
import { ActivityLogsPageComponent } from './activity-logs-page.component';

describe('ActivityLogsPageComponent', () => {
  let httpMock: HttpTestingController;

  const sampleLog: AuditLogItem = {
    _id: 'log-1',
    user: { _id: 'a1', name: 'System Admin', email: 'admin@example.com', role: 'admin' },
    actorName: 'System Admin',
    actorEmail: 'admin@example.com',
    actorRole: 'admin',
    action: 'DOCUMENT_UPLOAD',
    entityType: 'document',
    entityId: 'doc-1',
    entityName: 'Q4 Audit Report',
    description: 'Uploaded document "Q4 Audit Report" (PDF)',
    status: 'success',
    ipAddress: '127.0.0.1',
    userAgent: 'Vitest Browser',
    metadata: {
      fileType: 'PDF',
      fileSize: 2048,
      categoryName: 'Reports',
      token: 'SHOULD_NEVER_RENDER',
      password: 'SECRET_PASSWORD',
      privateUrl: 'https://private.example.com/hidden',
    },
    createdAt: '2026-12-09T12:00:00.000Z',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActivityLogsPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  const flushLogs = (data: AuditLogItem[] = [sampleLog], page = 1, totalPages = 2) => {
    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/audit-logs`);
    req.flush({
      success: true,
      data,
      totalRecords: data.length * totalPages,
      pagination: {
        totalRecords: data.length * totalPages,
        totalPages,
        currentPage: page,
        limit: 20,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
    return req;
  };

  it('loads activity logs from backend, renders columns, and opens Activity Details safely without exposing secrets', () => {
    const fixture = TestBed.createComponent(ActivityLogsPageComponent);
    fixture.detectChanges();

    const initReq = flushLogs();
    expect(initReq.request.params.get('page')).toBe('1');
    expect(initReq.request.params.get('limit')).toBe('20');
    expect(initReq.request.params.get('order')).toBe('desc');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const text = root.textContent || '';
    expect(text).toContain('Activity Logs');
    expect(text).toContain('Monitor and review actions performed across your document workspace.');
    expect(text).toContain('System Admin');
    expect(text).toContain('Document Uploaded');
    expect(text).toContain('Q4 Audit Report');
    expect(text).toContain('Success');

    const inspectBtn = root.querySelector(
      'button[aria-label="Inspect activity details"]'
    ) as HTMLButtonElement | null;
    expect(inspectBtn).toBeTruthy();
    inspectBtn?.click();
    fixture.detectChanges();

    const dialogText = root.querySelector('[role="dialog"]')?.textContent || '';
    expect(dialogText).toContain('Safe Metadata');
    expect(dialogText).toContain('Reports');
    expect(dialogText).not.toContain('SHOULD_NEVER_RENDER');
    expect(dialogText).not.toContain('SECRET_PASSWORD');
    expect(dialogText).not.toContain('https://private.example.com/hidden');
  });

  it('queries backend API on filters, date range, search, clear filters, and pagination', () => {
    vi.useFakeTimers();

    const fixture = TestBed.createComponent(ActivityLogsPageComponent);
    fixture.detectChanges();
    flushLogs();
    fixture.detectChanges();

    const cmp = fixture.componentInstance;

    // Action filter triggers backend call
    cmp.onActionChange('LOGIN_FAILED');
    const actionReq = flushLogs([], 1, 1);
    expect(actionReq.request.params.get('action')).toBe('LOGIN_FAILED');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No matching activity records found'
    );

    // Entity type & status filters trigger backend calls
    cmp.onEntityTypeChange('authentication');
    const entityReq = flushLogs([], 1, 1);
    expect(entityReq.request.params.get('entityType')).toBe('authentication');

    cmp.onStatusChange('failed');
    const statusReq = flushLogs([], 1, 1);
    expect(statusReq.request.params.get('status')).toBe('failed');

    // Date range validation and valid query
    cmp.startDate.set('2026-12-10');
    cmp.onEndDateChange('2026-12-01');
    httpMock.expectNone(`${environment.apiBaseUrl}/audit-logs`);
    expect(cmp.error()).toContain('Start date cannot be later than end date.');

    cmp.onEndDateChange('2026-12-15');
    const dateReq = flushLogs([sampleLog], 1, 2);
    expect(dateReq.request.params.get('startDate')).toBe('2026-12-10');
    expect(dateReq.request.params.get('endDate')).toBe('2026-12-15');

    // Search debounce triggers backend call
    cmp.onSearchChange('admin@example.com');
    vi.advanceTimersByTime(350);
    const searchReq = flushLogs([sampleLog], 1, 2);
    expect(searchReq.request.params.get('search')).toBe('admin@example.com');

    // Pagination triggers backend call for page 2
    cmp.goToPage(2);
    const page2Req = flushLogs([sampleLog], 2, 2);
    expect(page2Req.request.params.get('page')).toBe('2');

    // Clear filters resets state & queries clean page 1
    cmp.resetFilters();
    const resetReq = flushLogs([sampleLog], 1, 2);
    expect(resetReq.request.params.get('page')).toBe('1');
    expect(resetReq.request.params.has('action')).toBe(false);
    expect(resetReq.request.params.has('search')).toBe(false);
  });
});
