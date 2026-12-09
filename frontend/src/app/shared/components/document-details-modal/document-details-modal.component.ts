import { Component, OnDestroy, effect, inject, input, output, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  LucideCalendar,
  LucideDownload,
  LucideFileText,
  LucideFolder,
  LucideHardDrive,
  LucideShield,
  LucideUser,
  LucideX,
} from '@lucide/angular';
import { DocumentItem } from '../../../core/models/document.model';
import { DocumentService } from '../../../core/services/document.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractApiErrorMessage, formatBytes, formatDateTime } from '../../utils/formatters';
import { FileTypeBadgeComponent } from '../file-type-badge/file-type-badge.component';

@Component({
  selector: 'app-document-details-modal',
  standalone: true,
  imports: [
    FileTypeBadgeComponent,
    LucideX,
    LucideDownload,
    LucideFileText,
    LucideFolder,
    LucideUser,
    LucideCalendar,
    LucideHardDrive,
    LucideShield,
  ],
  template: `
    @if (document(); as doc) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
      >
        <div class="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2.5">
                <h2 class="truncate text-lg font-semibold text-slate-900">{{ doc.name }}</h2>
                <app-file-type-badge [fileType]="doc.fileType" />
              </div>
              <p class="mt-0.5 truncate text-xs text-slate-500">{{ doc.originalFileName }}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                [disabled]="downloading()"
                (click)="onDownload(doc)"
                class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <svg lucideDownload [size]="16"></svg>
                <span>{{ downloading() ? 'Downloading...' : 'Download' }}</span>
              </button>
              <button
                type="button"
                (click)="closeModal()"
                class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close details"
              >
                <svg lucideX [size]="18"></svg>
              </button>
            </div>
          </div>

          <!-- Body -->
          <div class="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-5">
            <!-- Metadata Panel -->
            <div class="space-y-4 lg:col-span-2">
              <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Document Metadata
                </h3>

                <div class="flex items-start gap-2.5">
                  <svg lucideFolder [size]="16" class="mt-0.5 shrink-0 text-slate-400"></svg>
                  <div>
                    <p class="text-xs text-slate-500">Category</p>
                    <p class="text-sm font-medium text-slate-900">{{ doc.category?.name || 'Uncategorized' }}</p>
                  </div>
                </div>

                <div class="flex items-start gap-2.5">
                  <svg lucideUser [size]="16" class="mt-0.5 shrink-0 text-slate-400"></svg>
                  <div class="min-w-0">
                    <p class="text-xs text-slate-500">Uploaded By</p>
                    <p class="text-sm font-medium text-slate-900">{{ doc.uploadedBy?.name || 'Unknown' }}</p>
                    @if (doc.uploadedBy?.email) {
                      <p class="truncate text-xs text-slate-500">{{ doc.uploadedBy?.email }}</p>
                    }
                  </div>
                </div>

                <div class="flex items-start gap-2.5">
                  <svg lucideCalendar [size]="16" class="mt-0.5 shrink-0 text-slate-400"></svg>
                  <div>
                    <p class="text-xs text-slate-500">Upload Date</p>
                    <p class="text-sm font-medium text-slate-900">{{ formatDateTime(doc.uploadedAt) }}</p>
                  </div>
                </div>

                <div class="flex items-start gap-2.5">
                  <svg lucideHardDrive [size]="16" class="mt-0.5 shrink-0 text-slate-400"></svg>
                  <div>
                    <p class="text-xs text-slate-500">File Size</p>
                    <p class="text-sm font-medium text-slate-900">{{ formatBytes(doc.fileSize) }}</p>
                  </div>
                </div>

                <div class="flex items-start gap-2.5">
                  <svg lucideShield [size]="16" class="mt-0.5 shrink-0 text-slate-400"></svg>
                  <div class="min-w-0">
                    <p class="text-xs text-slate-500">SHA-256 Checksum</p>
                    <p class="truncate font-mono text-xs text-slate-600" [title]="doc.checksum">
                      {{ doc.checksum }}
                    </p>
                  </div>
                </div>
              </div>

              <div class="rounded-xl border border-slate-200 bg-white p-4">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </h3>
                <p class="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                  {{ doc.description || 'No description provided for this document.' }}
                </p>
              </div>
            </div>

            <!-- Inline Preview Panel -->
            <div class="flex flex-col rounded-xl border border-slate-200 bg-slate-50 lg:col-span-3 min-h-[360px]">
              <div class="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 rounded-t-xl">
                <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Document Preview
                </span>
                @if (doc.previewable) {
                  <span class="text-xs text-slate-400">Secured via authenticated stream</span>
                }
              </div>

              <div class="flex flex-1 items-center justify-center p-3">
                @if (!doc.previewable) {
                  <div class="max-w-xs text-center py-10">
                    <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                      <svg lucideFileText [size]="24"></svg>
                    </div>
                    <p class="text-sm font-medium text-slate-900">
                      Inline preview unavailable for {{ doc.fileType }}
                    </p>
                    <p class="mt-1 text-xs text-slate-500">
                      Office documents cannot be rendered directly in the browser. Download the file to view it locally.
                    </p>
                    <button
                      type="button"
                      [disabled]="downloading()"
                      (click)="onDownload(doc)"
                      class="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <svg lucideDownload [size]="14"></svg>
                      Download {{ doc.fileType }}
                    </button>
                  </div>
                } @else if (previewLoading()) {
                  <div class="flex flex-col items-center gap-2 py-12 text-slate-500">
                    <span class="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"></span>
                    <span class="text-xs font-medium">Loading secure preview...</span>
                  </div>
                } @else if (previewError()) {
                  <div class="max-w-xs text-center py-10">
                    <p class="text-sm font-medium text-rose-700">Preview failed to load</p>
                    <p class="mt-1 text-xs text-slate-500">{{ previewError() }}</p>
                    <button
                      type="button"
                      (click)="onDownload(doc)"
                      class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <svg lucideDownload [size]="14"></svg>
                      Download Instead
                    </button>
                  </div>
                } @else if (isPdf(doc) && safePreviewUrl()) {
                  <iframe
                    [src]="safePreviewUrl()"
                    class="h-[440px] w-full rounded-lg border border-slate-200 bg-white"
                    title="PDF Document Preview"
                  ></iframe>
                } @else if (rawObjectUrl()) {
                  <img
                    [src]="rawObjectUrl()"
                    [alt]="doc.name"
                    class="max-h-[440px] max-w-full rounded-lg border border-slate-200 bg-white object-contain"
                  />
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class DocumentDetailsModalComponent implements OnDestroy {
  private readonly documentService = inject(DocumentService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly toast = inject(ToastService);

  readonly document = input<DocumentItem | null>(null);
  readonly closed = output<void>();

  readonly downloading = signal(false);
  readonly previewLoading = signal(false);
  readonly previewError = signal<string | null>(null);
  readonly rawObjectUrl = signal<string | null>(null);
  readonly safePreviewUrl = signal<SafeResourceUrl | null>(null);

  readonly formatBytes = formatBytes;
  readonly formatDateTime = formatDateTime;

  constructor() {
    effect(() => {
      const doc = this.document();
      this.revokePreviewUrl();
      this.previewError.set(null);

      if (doc && doc.previewable) {
        this.loadPreview(doc._id);
      }
    });
  }

  ngOnDestroy(): void {
    this.revokePreviewUrl();
  }

  isPdf(doc: DocumentItem): boolean {
    return doc.fileType.toUpperCase() === 'PDF';
  }

  closeModal(): void {
    this.revokePreviewUrl();
    this.closed.emit();
  }

  onDownload(doc: DocumentItem): void {
    this.downloading.set(true);
    this.documentService.downloadDocument(doc._id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = window.document.createElement('a');
        anchor.href = url;
        anchor.download = doc.originalFileName || `${doc.name}.${doc.fileType.toLowerCase()}`;
        anchor.click();
        URL.revokeObjectURL(url);
        this.downloading.set(false);
      },
      error: (err) => {
        this.downloading.set(false);
        this.toast.error(extractApiErrorMessage(err, 'Failed to download document'));
      },
    });
  }

  private loadPreview(id: string): void {
    this.previewLoading.set(true);
    this.documentService.previewDocument(id).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        this.rawObjectUrl.set(objectUrl);
        this.safePreviewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl));
        this.previewLoading.set(false);
      },
      error: (err) => {
        this.previewLoading.set(false);
        this.previewError.set(extractApiErrorMessage(err, 'Unable to load preview'));
      },
    });
  }

  private revokePreviewUrl(): void {
    const existing = this.rawObjectUrl();
    if (existing) {
      URL.revokeObjectURL(existing);
      this.rawObjectUrl.set(null);
      this.safePreviewUrl.set(null);
    }
  }
}
