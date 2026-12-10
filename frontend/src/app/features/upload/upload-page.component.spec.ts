import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { UploadPageComponent } from './upload-page.component';

describe('UploadPageComponent', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UploadPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('displays authenticated uploader identity, validates files, and submits FormData without arbitrary uploadedBy', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    authService.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      success: true,
      data: {
        user: { _id: 'u1', name: 'Alice Uploader', email: 'alice@example.com', role: 'user', isActive: true },
      },
    });

    const fixture = TestBed.createComponent(UploadPageComponent);
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush({
      success: true,
      data: [{ _id: 'c1', name: 'Contracts', description: '', documentCount: 0 }],
    });
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alice Uploader');

    // Reject unsupported extension
    const badFile = new File(['MZ'], 'script.exe', { type: 'application/x-msdownload' });
    cmp.onFileSelected({ target: { files: [badFile], value: '' } } as unknown as Event);
    expect(cmp.fileError()).toContain('Unsupported file format');
    expect(cmp.selectedFile()).toBeNull();

    // Accept valid PDF
    const goodFile = new File(['%PDF-1.4'], 'vendor-contract.pdf', { type: 'application/pdf' });
    cmp.onFileSelected({ target: { files: [goodFile], value: '' } } as unknown as Event);
    expect(cmp.fileError()).toBeNull();
    expect(cmp.selectedFile()?.name).toBe('vendor-contract.pdf');

    cmp.onSubmit();
    const uploadReq = httpMock.expectOne(`${environment.apiBaseUrl}/documents`);
    expect(uploadReq.request.method).toBe('POST');
    expect(uploadReq.request.withCredentials).toBe(true);
    const body = uploadReq.request.body as FormData;
    expect(body.has('uploadedBy')).toBe(false);
    expect(body.get('category')).toBe('c1');
    uploadReq.flush({ success: true, data: { _id: 'd1' } });

    expect(navSpy).toHaveBeenCalledWith(['/documents']);
  });

  it('redirects to /my-documents after upload when opened with returnTo=my-documents', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [UploadPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap({ returnTo: 'my-documents' }) },
          },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    authService.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      success: true,
      data: {
        user: { _id: 'u1', name: 'Alice Uploader', email: 'alice@example.com', role: 'user', isActive: true },
      },
    });

    const fixture = TestBed.createComponent(UploadPageComponent);
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush({
      success: true,
      data: [{ _id: 'c1', name: 'Contracts', description: '', documentCount: 0 }],
    });

    const cmp = fixture.componentInstance;
    const goodFile = new File(['%PDF-1.4'], 'my-upload.pdf', { type: 'application/pdf' });
    cmp.onFileSelected({ target: { files: [goodFile], value: '' } } as unknown as Event);
    cmp.onSubmit();

    const uploadReq = httpMock.expectOne(`${environment.apiBaseUrl}/documents`);
    uploadReq.flush({ success: true, data: { _id: 'd2' } });
    expect(navSpy).toHaveBeenCalledWith(['/my-documents']);
  });
});
