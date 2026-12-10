import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import JSZip from 'jszip';
import { vi } from 'vitest';
import * as XLSX from 'xlsx';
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

  const docLegacyWord: DocumentItem = {
    ...pdfDoc,
    _id: 'doc-doc-1',
    name: 'Legacy Word',
    originalFileName: 'legacy.doc',
    fileType: 'DOC',
    mimeType: 'application/msword',
    previewable: false,
  };

  const xlsxDoc: DocumentItem = {
    ...pdfDoc,
    _id: 'doc-xlsx-1',
    name: 'Financial Workbook',
    originalFileName: 'financials.xlsx',
    fileType: 'XLSX',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    previewable: true,
  };

  const docxDoc: DocumentItem = {
    ...pdfDoc,
    _id: 'doc-docx-1',
    name: 'Test Word',
    originalFileName: 'notes.docx',
    fileType: 'DOCX',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    previewable: true,
  };

  const waitUntil = async (predicate: () => boolean, timeoutMs = 4000): Promise<void> => {
    const start = Date.now();
    while (!predicate()) {
      if (Date.now() - start > timeoutMs) {
        throw new Error('Timed out waiting for async preview completion');
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  };

  const buildDocxBlob = async (): Promise<Blob> => {
    const zip = new JSZip();
    zip.file(
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
    );
    zip.file(
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
    );
    zip.file(
      'word/_rels/document.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/pixel.png"/>
</Relationships>`
    );
    zip.file(
      'word/media/pixel.png',
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      { base64: true }
    );
    zip.file(
      'word/document.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>DOCX Modal Heading</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Formatted Bold Text</w:t></w:r></w:p>
    <w:tbl><w:tr><w:tc><w:p><w:r><w:t>ColA</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>ColB</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
    <w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:blipFill><a:blip r:embed="rId2" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>
  </w:body>
</w:document>`
    );
    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    return new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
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

  it('shows unsupported message for legacy DOC without fetching stream', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = docLegacyWord;
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-doc-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-doc-1',
          name: 'Legacy Word',
          originalFileName: 'legacy.doc',
          fileType: 'DOC',
          mimeType: 'application/msword',
          fileSize: 1024,
          previewable: false,
          previewMode: 'unsupported',
          previewUrl: null,
          expiresAt: null,
          message: 'In-browser preview is not supported for DOC files.',
        },
      });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('In-browser preview unavailable for DOC');
    expect(text).toContain('Download DOC');
  });

  it('renders multi-worksheet XLSX tables with tab switching and zoom controls', async () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = xlsxDoc;
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-xlsx-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-xlsx-1',
          name: 'Financial Workbook',
          originalFileName: 'financials.xlsx',
          fileType: 'XLSX',
          mimeType: xlsxDoc.mimeType,
          fileSize: 4096,
          previewable: true,
          previewMode: 'spreadsheet',
          previewUrl: 'http://localhost:5000/api/documents/doc-xlsx-1/preview?pt=xlsx123',
          expiresAt: '2026-12-10T12:00:00.000Z',
        },
      });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ['Department', 'Spend'],
        ['Engineering', 9500],
      ]),
      'Summary'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ['Vendor', 'Status'],
        ['Cloudinary', 'Active'],
      ]),
      'Vendors'
    );
    const xlsxBytes = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));

    httpMock
      .expectOne('http://localhost:5000/api/documents/doc-xlsx-1/preview?pt=xlsx123')
      .flush(new Blob([xlsxBytes], { type: xlsxDoc.mimeType }));

    const modal = fixture.debugElement.children[0].componentInstance as DocumentDetailsModalComponent;
    await waitUntil(() => !modal.previewLoading());
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(root.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    expect(tabs.length).toBe(2);
    expect(root.textContent).toContain('Engineering');
    expect(root.textContent).toContain('9500');

    tabs[1].click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Cloudinary');
    expect(root.textContent).toContain('Active');

    modal.adjustZoom(25);
    fixture.detectChanges();
    expect(modal.imageZoom()).toBe(125);
  });

  it('renders formatted DOCX headings, bold text, tables, and embedded images cleanly', async () => {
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
          mimeType: docxDoc.mimeType,
          fileSize: 2048,
          previewable: true,
          previewMode: 'docx',
          previewUrl: 'http://localhost:5000/api/documents/doc-docx-1/preview?pt=docx123',
          expiresAt: '2026-12-10T12:00:00.000Z',
        },
      });

    const blob = await buildDocxBlob();
    httpMock
      .expectOne('http://localhost:5000/api/documents/doc-docx-1/preview?pt=docx123')
      .flush(blob);

    const modal = fixture.debugElement.children[0].componentInstance as DocumentDetailsModalComponent;
    await waitUntil(() => !modal.previewLoading());
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.dms-docx-content h1')?.textContent).toContain('DOCX Modal Heading');
    expect(root.querySelector('.dms-docx-content strong')?.textContent).toContain('Formatted Bold Text');
    expect(root.querySelector('.dms-docx-content table')).not.toBeNull();
    expect(root.querySelector('.dms-docx-content img')?.getAttribute('src')).toContain(
      'data:image/png;base64,'
    );
  });

  it('displays clear error state on corrupted spreadsheet or unauthorized preview responses', async () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = xlsxDoc;
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-xlsx-1/preview?format=json`)
      .flush({ message: 'Authentication required.' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Preview failed to load');
    expect(root.textContent).toContain('Authentication required.');

    const modal = fixture.debugElement.children[0].componentInstance as DocumentDetailsModalComponent;
    modal.reloadPreview();
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-xlsx-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-xlsx-1',
          name: 'Financial Workbook',
          originalFileName: 'financials.xlsx',
          fileType: 'XLSX',
          mimeType: xlsxDoc.mimeType,
          fileSize: 64,
          previewable: true,
          previewMode: 'spreadsheet',
          previewUrl: 'http://localhost:5000/api/documents/doc-xlsx-1/preview?pt=corrupt1',
          expiresAt: '2026-12-10T12:00:00.000Z',
        },
      });

    httpMock
      .expectOne('http://localhost:5000/api/documents/doc-xlsx-1/preview?pt=corrupt1')
      .flush(new Blob(['INVALID-EXCEL-DATA'], { type: xlsxDoc.mimeType }));

    await waitUntil(() => !modal.previewLoading());
    fixture.detectChanges();

    expect(modal.previewError()).toBeTruthy();
    expect(root.textContent).toContain('Preview failed to load');
    expect(root.textContent).toContain('Download Instead');
  });

  it('shows permission-aware Delete button only when canDelete is true and closes on Escape', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.doc = docLegacyWord;
    fixture.componentInstance.allowDelete.set(false);
    fixture.detectChanges();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/documents/doc-doc-1/preview?format=json`)
      .flush({
        success: true,
        data: {
          documentId: 'doc-doc-1',
          name: 'Legacy Word',
          originalFileName: 'legacy.doc',
          fileType: 'DOC',
          mimeType: 'application/msword',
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
