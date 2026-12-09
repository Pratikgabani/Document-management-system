import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { DocumentItem } from '../../../core/models/document.model';
import { DocumentDetailsModalComponent } from './document-details-modal.component';

@Component({
  standalone: true,
  imports: [DocumentDetailsModalComponent],
  template: `<app-document-details-modal [document]="doc" [startExpanded]="expanded" [canDelete]="allowDelete()" (deleteRequested)="onDelete($event)" (closed)="onClosed()" />`,
})
class TestHostComponent {
  doc: DocumentItem | null = null;
  expanded = false;
  allowDelete = signal(false);
  deletedCount = 0;
  closedCount = 0;
  onDelete(_doc: DocumentItem): void {
    this.deletedCount++;
  }
  onClosed(): void {
    this.closedCount++;
  }
}

describe('DocumentDetailsModalComponent', () => {
  let httpMock: HttpTestingController;

  const pdfDoc: DocumentItem = {
    _id: 'doc-pdf-1',
    name: 'Test PDF',
    originalFileName: 'test.pdf',
    fileType: 'PDF',
    mimeType: 'application/pdf',
    fileSize: 1024,
    category: { _id: 'c1', name: 'Contracts' },
    description: 'PDF desc',
    uploadedBy: { _id: 'u1', name: 'Alice', email: 'alice@example.com' },
    uploadedAt: '2026-12-09T10:00:00.000Z',
    checksum: 'abc',
    previewable: true,
  };

  const jpegDoc: DocumentItem = {
    ...pdfDoc,
    _id: 'doc-jpg-1',
    name: 'Test Image',
    originalFileName: 'photo.jpeg',
    fileType: 'JPEG',
    mimeType: 'image/jpeg',
  };

  const docxDoc: DocumentItem = {
    ...pdfDoc,
    _id: 'doc-docx-1',
    name: 'Test Word',
    originalFileName: 'notes.docx',
    fileType: 'DOCX',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    previewable: false,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('loads PDF preview without revoking the ObjectURL prematurely in effect()', () => {
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-pdf-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = pdfDoc;
    fixture.detectChanges();

    const infoReq = httpMock.expectOne(
      `${environment.apiBaseUrl}/documents/doc-pdf-1/preview?format=json`
    );
    expect(infoReq.request.withCredentials).toBe(true);
    infoReq.flush({
      success: true,
      data: {
        documentId: 'doc-pdf-1',
        name: 'Test PDF',
        originalFileName: 'test.pdf',
        fileType: 'PDF',
        mimeType: 'application/pdf',
        fileSize: 1024,
        previewable: true,
        previewMode: 'pdf',
        previewUrl: 'http://localhost:5000/api/documents/doc-pdf-1/preview?pt=signed123',
        expiresAt: '2026-12-09T12:00:00.000Z',
      },
    });

    const blobReq = httpMock.expectOne(
      'http://localhost:5000/api/documents/doc-pdf-1/preview?pt=signed123'
    );
    expect(blobReq.request.responseType).toBe('blob');
    blobReq.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    fixture.detectChanges();

    const modal = fixture.debugElement.children[0].componentInstance as DocumentDetailsModalComponent;
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).not.toHaveBeenCalled();
    expect(modal.rawObjectUrl()).toBe('blob:mock-pdf-url');
    expect(modal.safePreviewUrl()).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('iframe')).not.toBeNull();
  });

  it('supports image preview and zoom controls for JPEG files', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-jpg-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = jpegDoc;
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-jpg-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-jpg-1',
          name: 'Test Image',
          originalFileName: 'photo.jpeg',
          fileType: 'JPEG',
          mimeType: 'image/jpeg',
          fileSize: 1024,
          previewable: true,
          previewMode: 'image',
          previewUrl: 'http://localhost:5000/api/documents/doc-jpg-1/preview?pt=img123',
          expiresAt: '2026-12-09T12:00:00.000Z',
        },
      });

    httpMock
      .expectOne('http://localhost:5000/api/documents/doc-jpg-1/preview?pt=img123')
      .flush(new Blob(['img'], { type: 'image/jpeg' }));
    fixture.detectChanges();

    const modal = fixture.debugElement.children[0].componentInstance as DocumentDetailsModalComponent;
    expect(modal.imageZoom()).toBe(100);
    modal.adjustZoom(25);
    expect(modal.imageZoom()).toBe(125);
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).not.toBeNull();
  });

  it('shows unsupported message for DOCX without fetching stream', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = docxDoc;
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-docx-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-docx-1',
          name: 'Test Word',
          originalFileName: 'notes.docx',
          fileType: 'DOCX',
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          fileSize: 1024,
          previewable: false,
          previewMode: 'unsupported',
          previewUrl: null,
          expiresAt: null,
          message: 'In-browser preview is not supported for DOCX files.',
        },
      });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('In-browser preview unavailable for DOCX');
    expect(text).toContain('Download DOCX');
  });

  it('shows permission-aware Delete button only when canDelete is true and closes on Escape', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = docxDoc;
    fixture.componentInstance.allowDelete.set(false);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-docx-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-docx-1',
          name: 'Test Word',
          originalFileName: 'notes.docx',
          fileType: 'DOCX',
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          fileSize: 1024,
          previewable: false,
          previewMode: 'unsupported',
          previewUrl: null,
          expiresAt: null,
        },
      });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).not.toContain('Delete');

    fixture.componentInstance.allowDelete.set(true);
    fixture.detectChanges();

    const deleteBtn = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Delete')
    );
    expect(deleteBtn).toBeTruthy();
    deleteBtn?.click();
    expect(fixture.componentInstance.deletedCount).toBe(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(fixture.componentInstance.closedCount).toBe(1);
  });
});
