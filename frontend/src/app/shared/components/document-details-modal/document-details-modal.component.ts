import {
  Component,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  LucideCalendar,
  LucideDownload,
  LucideExternalLink,
  LucideFileText,
  LucideFolder,
  LucideHardDrive,
  LucideMaximize2,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideShield,
  LucideUser,
  LucideX,
  LucideZoomIn,
  LucideZoomOut,
} from '@lucide/angular';
import { Subscription, of, switchMap } from 'rxjs';
import { DocumentItem } from '../../../core/models/document.model';
import { DocumentPreviewInfo, DocumentService } from '../../../core/services/document.service';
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
    LucideExternalLink,
    LucideFileText,
    LucideFolder,
    LucideUser,
    LucideCalendar,
    LucideHardDrive,
    LucideShield,
    LucideZoomIn,
    LucideZoomOut,
    LucideRotateCcw,
    LucideRefreshCw,
    LucideMaximize2,
  ],
  template: `
    @if (document(); as doc) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          [class.max-w-5xl]="expandedPreview()"
          [class.max-w-4xl]="!expandedPreview()"
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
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
                (click)="expandedPreview.set(!expandedPreview())"
                class="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <svg lucideMaximize2 [size]="14"></svg>
                <span>{{ expandedPreview() ? 'Show Metadata' : 'Expand Preview' }}</span>
              </button>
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
          <div
            class="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 sm:p-6"
            [class.lg:grid-cols-5]="!expandedPreview()"
          >
            <!-- Metadata Panel -->
            @if (!expandedPreview()) {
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
            }

            <!-- Inline Preview Panel -->
            <div
              class="flex flex-col rounded-xl border border-slate-200 bg-slate-50 min-h-[380px]"
              [class.lg:col-span-3]="!expandedPreview()"
            >
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 rounded-t-xl">
                <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Document Preview
                </span>

                <div class="flex items-center gap-2">
                  @if (previewInfo()?.previewMode === 'image' && rawObjectUrl()) {
                    <div class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        [disabled]="imageZoom() <= 50"
                        (click)="adjustZoom(-25)"
                        class="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-40"
                        title="Zoom Out"
                        aria-label="Zoom Out"
                      >
                        <svg lucideZoomOut [size]="14"></svg>
                      </button>
                      <span class="px-2 text-xs font-medium text-slate-700">{{ imageZoom() }}%</span>
                      <button
                        type="button"
                        [disabled]="imageZoom() >= 250"
                        (click)="adjustZoom(25)"
                        class="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-40"
                        title="Zoom In"
                        aria-label="Zoom In"
                      >
                        <svg lucideZoomIn [size]="14"></svg>
                      </button>
                      <button
                        type="button"
                        (click)="imageZoom.set(100)"
                        class="rounded p-1 text-slate-600 hover:bg-white"
                        title="Reset Zoom"
                        aria-label="Reset Zoom"
                      >
                        <svg lucideRotateCcw [size]="13"></svg>
                      </button>
                    </div>
                  }

                  @if (isPdf(doc) && rawObjectUrl()) {
                    <button
                      type="button"
                      (click)="openPdfInNewTab()"
                      class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <svg lucideExternalLink [size]="13"></svg>
                      <span>Open Tab</span>
                    </button>
                  }

                  @if (doc.previewable && !previewLoading()) {
                    <button
                      type="button"
                      (click)="reloadPreview()"
                      class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      title="Refresh Preview"
                    >
                      <svg lucideRefreshCw [size]="13"></svg>
                    </button>
                  }
                </div>
              </div>

              <div class="flex flex-1 items-center justify-center overflow-auto p-3">
                @if (previewLoading()) {
                  <div class="flex flex-col items-center gap-2 py-12 text-slate-500">
                    <span class="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"></span>
                    <span class="text-xs font-medium">Loading secure preview...</span>
                  </div>
                } @else if (previewError()) {
                  <div class="max-w-xs text-center py-10">
                    <p class="text-sm font-medium text-rose-700">Preview failed to load</p>
                    <p class="mt-1 text-xs text-slate-500">{{ previewError() }}</p>
                    <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        (click)="reloadPreview()"
                        class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <svg lucideRefreshCw [size]="14"></svg>
                        Retry
                      </button>
                      <button
                        type="button"
                        (click)="onDownload(doc)"
                        class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        <svg lucideDownload [size]="14"></svg>
                        Download Instead
                      </button>
                    </div>
                  </div>
                } @else if (!isPreviewable(doc)) {
                  <div class="max-w-xs text-center py-10">
                    <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                      <svg lucideFileText [size]="24"></svg>
                    </div>
                    <p class="text-sm font-medium text-slate-900">
                      In-browser preview unavailable for {{ doc.fileType }}
                    </p>
                    <p class="mt-1 text-xs text-slate-500">
                      {{
                        previewInfo()?.message ||
                          'Office documents cannot be rendered directly in the browser. Download the file to view it locally.'
                      }}
                    </p>
                    <button
                      type="button"
                      [disabled]="downloading()"
                      (click)="onDownload(doc)"
                      class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <svg lucideDownload [size]="14"></svg>
                      Download {{ doc.fileType }}
                    </button>
                  </div>
                } @else if (isPdf(doc) && safePreviewUrl()) {
                  <iframe
                    [src]="safePreviewUrl()"
                    class="w-full rounded-lg border border-slate-200 bg-white"
                    [class.h-[62vh]]="expandedPreview()"
                    [class.h-[460px]]="!expandedPreview()"
                    title="PDF Document Preview"
                  ></iframe>
                } @else if (rawObjectUrl()) {
                  <div class="flex max-h-[62vh] w-full items-center justify-center overflow-auto">
                    <img
                      [src]="rawObjectUrl()"
                      [alt]="doc.name"
                      class="rounded-lg border border-slate-200 bg-white object-contain transition-transform duration-150"
                      [style.width.%]="imageZoom()"
                      [style.maxWidth]="imageZoom() > 100 ? 'none' : '100%'"
                      [style.maxHeight]="imageZoom() > 100 ? 'none' : '460px'"
                    />
                  </div>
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
  readonly startExpanded = input<boolean>(false);
  readonly closed = output<void>();

  readonly downloading = signal(false);
  readonly previewLoading = signal(false);
  readonly previewError = signal<string | null>(null);
  readonly previewInfo = signal<DocumentPreviewInfo | null>(null);
  readonly rawObjectUrl = signal<string | null>(null);
  readonly safePreviewUrl = signal<SafeResourceUrl | null>(null);
  readonly imageZoom = signal(100);
  readonly expandedPreview = signal(false);

  readonly formatBytes = formatBytes;
  readonly formatDateTime = formatDateTime;

  private previewSub?: Subscription;

  constructor() {
    effect(() => {
      const doc = this.document();
      const expand = this.startExpanded();

      // Use untracked() so reading/resetting preview signals never creates an effect re-trigger loop
      untracked(() => {
        this.previewSub?.unsubscribe();
        this.revokePreviewUrl();
        this.previewError.set(null);
        this.previewInfo.set(null);
        this.imageZoom.set(100);
        this.expandedPreview.set(expand);

        if (doc) {
          this.loadPreview(doc);
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.previewSub?.unsubscribe();
    this.revokePreviewUrl();
  }

  isPdf(doc: DocumentItem): boolean {
    return doc.fileType.toUpperCase() === 'PDF';
  }

  isPreviewable(doc: DocumentItem): boolean {
    const info = this.previewInfo();
    return info ? info.previewable : doc.previewable;
  }

  adjustZoom(delta: number): void {
    this.imageZoom.update((z) => Math.min(250, Math.max(50, z + delta)));
  }

  openPdfInNewTab(): void {
    const url = this.rawObjectUrl();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  reloadPreview(): void {
    const doc = this.document();
    if (doc) {
      this.previewSub?.unsubscribe();
      this.revokePreviewUrl();
      this.previewError.set(null);
      this.loadPreview(doc);
    }
  }

  closeModal(): void {
    this.previewSub?.unsubscribe();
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

  private loadPreview(doc: DocumentItem): void {
    this.previewLoading.set(true);

    this.previewSub = this.documentService
      .getPreviewInfo(doc._id)
      .pipe(
        switchMap((info) => {
          this.previewInfo.set(info);
          if (!info.previewable || !info.previewUrl) {
            return of(null);
          }
          return this.documentService.previewDocument(info.previewUrl);
        })
      )
      .subscribe({
        next: (blob) => {
          if (blob instanceof Blob) {
            const typedBlob =
              blob.type || !doc.mimeType ? blob : new Blob([blob], { type: doc.mimeType });
            const objectUrl = URL.createObjectURL(typedBlob);
            this.rawObjectUrl.set(objectUrl);
            this.safePreviewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl));
          }
          this.previewLoading.set(false);
        },
        complete: () => {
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
