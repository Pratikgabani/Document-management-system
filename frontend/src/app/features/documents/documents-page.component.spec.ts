import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { DocumentItem } from '../../core/models/document.model';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { DocumentsPageComponent } from './documents-page.component';

describe('DocumentsPageComponent (Ownership & Uploader Display)', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;

  const alice: User = {
    _id: 'u1',
    name: 'Alice Owner',
    email: 'alice@example.com',
    role: 'user',
    isActive: true,
  };

  const admin: User = {
    _id: 'a1',
    name: 'System Admin',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
  };

  const sampleDocs: DocumentItem[] = [
    {
      _id: 'd1',
      name: 'Alice Own PDF',
      originalFileName: 'alice.pdf',
      fileType: 'PDF',
      mimeType: 'application/pdf',
      fileSize: 2048,
      category: { _id: 'c1', name: 'Contracts' },
      description: 'Owned by Alice',
      uploadedBy: { _id: 'u1', name: 'Alice Owner', email: 'alice@example.com' },
      uploadedAt: '2026-12-09T10:00:00.000Z',
      checksum: 'abc123',
      previewable: true,
    },
    {
      _id: 'd2',
      name: 'Bob Other PDF',
      originalFileName: 'bob.pdf',
      fileType: 'PDF',
      mimeType: 'application/pdf',
      fileSize: 4096,
      category: { _id: 'c1', name: 'Contracts' },
      description: 'Owned by Bob',
      uploadedBy: { _id: 'u2', name: 'Bob Other', email: 'bob@example.com' },
      uploadedAt: '2026-12-09T11:00:00.000Z',
      checksum: 'def456',
      previewable: true,
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DocumentsPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  const flushInitialRequests = () => {
    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush({ success: true, data: [] });
    httpMock
      .expectOne((r) => r.url === `${environment.apiBaseUrl}/documents`)
      .flush({
        success: true,
        data: sampleDocs,
        pagination: {
          totalRecords: 2,
          totalPages: 1,
          currentPage: 1,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
  };

  it('shows Delete action only on own documents for regular users and displays uploader details', () => {
    authService.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: alice } });

    const fixture = TestBed.createComponent(DocumentsPageComponent);
    fixture.detectChanges();
    flushInitialRequests();
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect(cmp.canDelete(sampleDocs[0])).toBe(true);
    expect(cmp.canDelete(sampleDocs[1])).toBe(false);

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Alice Owner');
    expect(text).toContain('alice@example.com');
    expect(text).toContain('Bob Other');
    expect(text).toContain('bob@example.com');
  });

  it('allows Admins to delete any document', () => {
    authService.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: admin } });

    const fixture = TestBed.createComponent(DocumentsPageComponent);
    fixture.detectChanges();
    flushInitialRequests();
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect(cmp.canDelete(sampleDocs[0])).toBe(true);
    expect(cmp.canDelete(sampleDocs[1])).toBe(true);

    // Test row action dropdown menu open and Escape close
    const root = fixture.nativeElement as HTMLElement;
    const moreBtn = root.querySelector('button[aria-label="More document actions"]') as HTMLButtonElement | null;
    expect(moreBtn).toBeTruthy();
    moreBtn?.click();
    fixture.detectChanges();

    expect(cmp.openMenuId()).toBe('d1');
    expect(root.textContent).toContain('Copy Checksum');
    expect(root.textContent).toContain('Delete Document');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(cmp.openMenuId()).toBeNull();
  });
});
