import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { DocumentItem } from '../../core/models/document.model';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { DocumentService } from '../../core/services/document.service';
import { MyDocumentsPageComponent } from './my-documents-page.component';

describe('MyDocumentsPageComponent', () => {
  let authService: AuthService;
  let documentService: DocumentService;
  let httpMock: HttpTestingController;

  const currentUser: User = {
    _id: 'user-a-1',
    name: 'Alice Owner',
    email: 'alice@example.com',
    role: 'user',
    isActive: true,
  };

  const myDocs: DocumentItem[] = [
    {
      _id: 'doc-1',
      name: 'Q4 Budget Sheet',
      originalFileName: 'budget.xlsx',
      fileType: 'XLSX',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      fileSize: 8192,
      category: { _id: 'cat-1', name: 'Invoices' },
      description: 'Quarterly spend breakdown',
      uploadedBy: { _id: 'user-a-1', name: 'Alice Owner', email: 'alice@example.com' },
      uploadedAt: '2026-12-10T10:00:00.000Z',
      checksum: 'chk-1',
      previewable: true,
    },
    {
      _id: 'doc-2',
      name: 'Compliance Handbook',
      originalFileName: 'handbook.pdf',
      fileType: 'PDF',
      mimeType: 'application/pdf',
      fileSize: 20480,
      category: { _id: 'cat-2', name: 'HR' },
      description: 'Annual employee handbook',
      uploadedBy: { _id: 'user-a-1', name: 'Alice Owner', email: 'alice@example.com' },
      uploadedAt: '2026-12-08T09:00:00.000Z',
      checksum: 'chk-2',
      previewable: true,
    },
  ];

  const categoriesPayload = [
    { _id: 'cat-1', name: 'Invoices', description: '', documentCount: 1 },
    { _id: 'cat-2', name: 'HR', description: '', documentCount: 1 },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyDocumentsPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    documentService = TestBed.inject(DocumentService);
    httpMock = TestBed.inject(HttpTestingController);

    authService.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: currentUser } });
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('fetches authenticated user documents from /api/documents/my, displays metadata, and toggles grid/list views', () => {
    const fixture = TestBed.createComponent(MyDocumentsPageComponent);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/categories`)
      .flush({ success: true, data: categoriesPayload });

    const req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.params.has('uploadedBy')).toBe(false);
    expect(req.request.params.get('sortBy')).toBe('uploadedAt');
    expect(req.request.params.get('order')).toBe('desc');
    req.flush({
      success: true,
      data: myDocs,
      pagination: {
        totalRecords: 2,
        totalPages: 1,
        currentPage: 1,
        limit: 12,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('My Documents');
    expect(root.textContent).toContain('2 files');
    expect(root.textContent).toContain('Q4 Budget Sheet');
    expect(root.textContent).toContain('Compliance Handbook');
    expect(root.textContent).toContain('Invoices');
    expect(root.textContent).toContain('8.0 KB');
    expect(root.querySelector('table')).not.toBeNull();

    const gridBtn = root.querySelector('button[aria-label="Grid view"]') as HTMLButtonElement;
    gridBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.viewMode()).toBe('grid');
    expect(root.querySelector('table')).toBeNull();
    expect(root.textContent).toContain('Q4 Budget Sheet');
    expect(root.textContent).toContain('Compliance Handbook');
  });

  it('applies search, category, file type, sorting, pagination, and handles large datasets & empty/error states', async () => {
    const fixture = TestBed.createComponent(MyDocumentsPageComponent);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/categories`)
      .flush({ success: true, data: categoriesPayload });

    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`)
      .flush({
        success: true,
        data: myDocs,
        pagination: {
          totalRecords: 144,
          totalPages: 12,
          currentPage: 1,
          limit: 12,
          hasNextPage: true,
          hasPrevPage: false,
        },
      });
    fixture.detectChanges();

    const cmp = fixture.componentInstance;

    // Sort oldest first
    cmp.onSortChange('asc');
    let req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.params.get('order')).toBe('asc');
    req.flush({
      success: true,
      data: [myDocs[1]],
      pagination: {
        totalRecords: 144,
        totalPages: 12,
        currentPage: 1,
        limit: 12,
        hasNextPage: true,
        hasPrevPage: false,
      },
    });

    // Category + File type + Pagination
    cmp.onCategoryChange('cat-1');
    req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.params.get('category')).toBe('cat-1');
    req.flush({
      success: true,
      data: [myDocs[0]],
      pagination: {
        totalRecords: 24,
        totalPages: 2,
        currentPage: 1,
        limit: 12,
        hasNextPage: true,
        hasPrevPage: false,
      },
    });

    cmp.onFileTypeChange('XLSX');
    req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.params.get('fileType')).toBe('XLSX');
    req.flush({
      success: true,
      data: [myDocs[0]],
      pagination: {
        totalRecords: 24,
        totalPages: 2,
        currentPage: 1,
        limit: 12,
        hasNextPage: true,
        hasPrevPage: false,
      },
    });

    cmp.goToPage(2);
    req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.params.get('page')).toBe('2');
    req.flush({
      success: true,
      data: [],
      pagination: {
        totalRecords: 24,
        totalPages: 2,
        currentPage: 2,
        limit: 12,
        hasNextPage: false,
        hasPrevPage: true,
      },
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No matching documents found');

    // Clear filters -> empty state (0 uploads)
    cmp.resetFilters();
    req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.params.has('category')).toBe(false);
    expect(req.request.params.has('fileType')).toBe(false);
    req.flush({
      success: true,
      data: [],
      pagination: {
        totalRecords: 0,
        totalPages: 1,
        currentPage: 1,
        limit: 12,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'You have not uploaded any documents yet'
    );

    // Debounced search
    cmp.onSearchChange('Budget');
    await new Promise((r) => setTimeout(r, 340));
    req = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(req.request.params.get('search')).toBe('Budget');
    req.flush({ message: 'Database unavailable' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Database unavailable');
  });

  it('supports preview modal, download, delete confirmation, and auto-refresh after upload', () => {
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-dl');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const fixture = TestBed.createComponent(MyDocumentsPageComponent);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/categories`)
      .flush({ success: true, data: categoriesPayload });
    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`)
      .flush({
        success: true,
        data: [myDocs[1]],
        pagination: {
          totalRecords: 1,
          totalPages: 1,
          currentPage: 1,
          limit: 12,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    fixture.detectChanges();

    const cmp = fixture.componentInstance;

    // Preview modal opens & checks /preview?format=json
    cmp.openDocument(myDocs[1], true);
    fixture.detectChanges();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-2/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-2',
          name: 'Compliance Handbook',
          originalFileName: 'handbook.pdf',
          fileType: 'PDF',
          mimeType: 'application/pdf',
          fileSize: 20480,
          previewable: true,
          previewMode: 'pdf',
          previewUrl: 'http://localhost:5000/api/documents/doc-2/preview?pt=tok',
          expiresAt: '2026-12-10T12:00:00.000Z',
        },
      });
    httpMock
      .expectOne('http://localhost:5000/api/documents/doc-2/preview?pt=tok')
      .flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('iframe')).not.toBeNull();
    cmp.selectedDocument.set(null);
    fixture.detectChanges();

    // Download triggers GET /api/documents/doc-2/download
    cmp.onDownload(myDocs[1]);
    const dlReq = httpMock.expectOne(`${environment.apiBaseUrl}/documents/doc-2/download`);
    expect(dlReq.request.withCredentials).toBe(true);
    dlReq.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    expect(createSpy).toHaveBeenCalled();
    expect(anchorClickSpy).toHaveBeenCalled();
    expect(revokeSpy).toHaveBeenCalled();

    // Delete with confirmation reloads /api/documents/my
    cmp.promptDelete(myDocs[1]);
    expect(cmp.docToDelete()?._id).toBe('doc-2');
    cmp.confirmDelete();
    const delReq = httpMock.expectOne(`${environment.apiBaseUrl}/documents/doc-2`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ success: true, data: { deletedId: 'doc-2', name: 'Compliance Handbook' } });

    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`)
      .flush({
        success: true,
        data: [],
        pagination: {
          totalRecords: 0,
          totalPages: 1,
          currentPage: 1,
          limit: 12,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });

    // Newly completed upload triggers automatic reload on page 1 newest first
    const fd = new FormData();
    fd.append('name', 'Fresh Upload');
    documentService.uploadDocument(fd).subscribe();
    const uploadReq = httpMock.expectOne(`${environment.apiBaseUrl}/documents`);
    uploadReq.flush({ success: true, data: myDocs[0] });

    const refreshReq = httpMock.expectOne((r) => r.url === `${environment.apiBaseUrl}/documents/my`);
    expect(refreshReq.request.params.get('page')).toBe('1');
    expect(refreshReq.request.params.get('order')).toBe('desc');
    refreshReq.flush({
      success: true,
      data: [myDocs[0]],
      pagination: {
        totalRecords: 1,
        totalPages: 1,
        currentPage: 1,
        limit: 12,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
  });
});
