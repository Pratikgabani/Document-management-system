import {
  Component,
  HostListener,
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
  LucideCheck,
  LucideCopy,
  LucideDownload,
  LucideExternalLink,
  LucideFolder,
  LucideHardDrive,
  LucideMaximize2,
  LucideRefreshCw,
  LucideRotateCcw,
  LucideShield,
  LucideTrash,
  LucideX,
  LucideZoomIn,
  LucideZoomOut,
} from '@lucide/angular';
import { Subscription, of, switchMap } from 'rxjs';
import { DocumentItem } from '../../../core/models/document.model';
import { DocumentPreviewInfo, DocumentService } from '../../../core/services/document.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  extractApiErrorMessage,
  formatBytes,
  formatDateTime,
  getInitials,
} from '../../utils/formatters';
import {
  ParsedDocxDocument,
  ParsedWorkbook,
  convertAndSanitizeDocx,
  parseSpreadsheetWorkbook,
} from '../../utils/office-preview.utils';
import { DocxPreviewComponent } from '../docx-preview/docx-preview.component';
import { FileTypeBadgeComponent } from '../file-type-badge/file-type-badge.component';
import { FileTypeIconComponent } from '../file-type-icon/file-type-icon.component';
import { SpreadsheetPreviewComponent } from '../spreadsheet-preview/spreadsheet-preview.component';

@Component({
  selector: 'app-document-details-modal',
  standalone: true,
  imports: [
    FileTypeBadgeComponent,
    FileTypeIconComponent,
    SpreadsheetPreviewComponent,
    DocxPreviewComponent,
    LucideX,
    LucideDownload,
    LucideExternalLink,
    LucideFolder,
    LucideCalendar,
    LucideHardDrive,
    LucideShield,
    LucideZoomIn,
    LucideZoomOut,
    LucideRotateCcw,
    LucideRefreshCw,
    LucideMaximize2,
    LucideCopy,
    LucideCheck,
    LucideTrash,
  ],
  template: `
    @if (document(); as doc) {
      <div
        class="dms-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 dark:bg-black/75 p-3 sm:p-5 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        (click)="onBackdropClick($event)"
      >
        <div
          class="dms-modal-panel flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          [class.max-w-5xl]="expandedPreview()"
          [class.max-w-4xl]="!expandedPreview()"
        >
          <!-- Header -->
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5 sm:px-6">
            <div class="flex min-w-0 items-center gap-3">
              <app-file-type-icon [fileType]="doc.fileType" size="md" />
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="truncate text-base font-semibold tracking-tight text-[var(--text-primary)]">
                    {{ doc.name }}
                  </h2>
                  <app-file-type-badge [fileType]="doc.fileType" />
                </div>
                <p class="mt-0.5 truncate text-xs text-[var(--text-muted)]">{{ doc.originalFileName }}</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                (click)="expandedPreview.set(!expandedPreview())"
                class="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <svg lucideMaximize2 [size]="13"></svg>
                <span>{{ expandedPreview() ? 'Show Metadata' : 'Expand Preview' }}</span>
              </button>

              @if (canDelete()) {
                <button
                  type="button"
                  (click)="deleteRequested.emit(doc)"
                  class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
                >
                  <svg lucideTrash [size]="13"></svg>
                  <span class="hidden sm:inline">Delete</span>
                </button>
              }

              <button
                type="button"
                [disabled]="downloading()"
                (click)="onDownload(doc)"
                class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
              >
                <svg lucideDownload [size]="14"></svg>
                <span>{{ downloading() ? 'Downloading...' : 'Download' }}</span>
              </button>

              <button
                type="button"
                (click)="closeModal()"
                class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                aria-label="Close details"
              >
                <svg lucideX [size]="17"></svg>
              </button>
            </div>
          </div>

          <!-- Body -->
          <div
            class="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:p-6"
            [class.lg:grid-cols-5]="!expandedPreview()"
          >
            <!-- Metadata Panel -->
            @if (!expandedPreview()) {
              <div class="space-y-4 lg:col-span-2">
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3.5">
                  <h3 class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Document Metadata
                  </h3>

                  <div class="flex items-start gap-2.5">
                    <svg lucideFolder [size]="15" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                    <div>
                      <p class="text-[11px] text-[var(--text-muted)]">Category</p>
                      <p class="text-[13px] font-medium text-[var(--text-primary)]">
                        {{ doc.category?.name || 'Uncategorized' }}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2.5">
                    <span class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-[9px] font-semibold text-[var(--text-secondary)]">
                      {{ getInitials(doc.uploadedBy?.name) }}
                    </span>
                    <div class="min-w-0">
                      <p class="text-[11px] text-[var(--text-muted)]">Uploaded By</p>
                      <p class="text-[13px] font-medium text-[var(--text-primary)]">
                        {{ doc.uploadedBy?.name || 'Unknown' }}
                      </p>
                      @if (doc.uploadedBy?.email) {
                        <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.uploadedBy?.email }}</p>
                      }
                    </div>
                  </div>

                  <div class="flex items-start gap-2.5">
                    <svg lucideCalendar [size]="15" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                    <div>
                      <p class="text-[11px] text-[var(--text-muted)]">Upload Date</p>
                      <p class="text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                        {{ formatDateTime(doc.uploadedAt) }}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-2.5">
                    <svg lucideHardDrive [size]="15" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                    <div>
                      <p class="text-[11px] text-[var(--text-muted)]">File Size & MIME Type</p>
                      <p class="text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                        {{ formatBytes(doc.fileSize) }} · <span class="text-xs font-normal text-[var(--text-muted)]">{{ doc.mimeType }}</span>
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div class="flex min-w-0 items-start gap-2.5">
                      <svg lucideShield [size]="15" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                      <div class="min-w-0">
                        <p class="text-[11px] text-[var(--text-muted)]">SHA-256 Checksum</p>
                        <p class="truncate font-mono text-[11px] text-[var(--text-secondary)]" [title]="doc.checksum">
                          {{ doc.checksum }}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      (click)="copyChecksum(doc.checksum)"
                      class="shrink-0 inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      aria-label="Copy SHA-256 checksum"
                    >
                      @if (checksumCopied()) {
                        <svg lucideCheck [size]="12" class="text-emerald-600 dark:text-emerald-400"></svg>
                        <span class="text-emerald-600 dark:text-emerald-400">Copied</span>
                      } @else {
                        <svg lucideCopy [size]="12"></svg>
                        <span>Copy</span>
                      }
                    </button>
                  </div>
                </div>

                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <h3 class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Description
                  </h3>
                  <p class="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                    {{ doc.description || 'No description provided for this document.' }}
                  </p>
                </div>
              </div>
            }

            <!-- Inline Preview Panel -->
            <div
              class="flex min-h-[380px] flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
              [class.lg:col-span-3]="!expandedPreview()"
            >
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Document Preview
                </span>

                <div class="flex items-center gap-2">
                  @if (supportsZoomControls()) {
                    <div class="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
                      <button
                        type="button"
                        [disabled]="imageZoom() <= 50"
                        (click)="adjustZoom(-25)"
                        class="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:opacity-40"
                        title="Zoom Out"
                        aria-label="Zoom Out"
                      >
                        <svg lucideZoomOut [size]="14"></svg>
                      </button>
                      <span class="px-2 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                        {{ imageZoom() }}%
                      </span>
                      <button
                        type="button"
                        [disabled]="imageZoom() >= 250"
                        (click)="adjustZoom(25)"
                        class="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] disabled:opacity-40"
                        title="Zoom In"
                        aria-label="Zoom In"
                      >
                        <svg lucideZoomIn [size]="14"></svg>
                      </button>
                      <button
                        type="button"
                        (click)="imageZoom.set(100)"
                        class="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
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
                      class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    >
                      <svg lucideExternalLink [size]="13"></svg>
                      <span>Open Tab</span>
                    </button>
                  }

                  @if ((previewInfo()?.previewable ?? doc.previewable) && !previewLoading()) {
                    <button
                      type="button"
                      (click)="reloadPreview()"
                      class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                      title="Refresh Preview"
                      aria-label="Refresh Preview"
                    >
                      <svg lucideRefreshCw [size]="13"></svg>
                    </button>
                  }
                </div>
              </div>

              <div
                class="flex flex-1 overflow-auto p-3.5"
                [class.items-stretch]="isOfficePreviewReady()"
                [class.justify-start]="isOfficePreviewReady()"
                [class.items-center]="!isOfficePreviewReady()"
                [class.justify-center]="!isOfficePreviewReady()"
              >
                @if (previewLoading()) {
                  <div class="flex flex-col items-center gap-2.5 py-12 text-[var(--text-muted)]">
                    <span class="h-7 w-7 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-blue-600 dark:border-t-blue-400"></span>
                    <span class="text-xs font-medium">{{ loadingLabel() }}</span>
                  </div>
                } @else if (previewError()) {
                  <div class="max-w-xs py-10 text-center">
                    <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">Preview failed to load</p>
                    <p class="mt-1 text-xs text-[var(--text-muted)]">{{ previewError() }}</p>
                    <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        (click)="reloadPreview()"
                        class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                      >
                        <svg lucideRefreshCw [size]="13"></svg>
                        Retry
                      </button>
                      <button
                        type="button"
                        (click)="onDownload(doc)"
                        class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        <svg lucideDownload [size]="13"></svg>
                        Download Instead
                      </button>
                    </div>
                  </div>
                } @else if (!isPreviewable(doc)) {
                  <!-- Structured Office / Raw File Info Card -->
                  <div class="w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center shadow-xs">
                    <div class="mx-auto mb-3 flex justify-center">
                      <app-file-type-icon [fileType]="doc.fileType" size="lg" />
                    </div>
                    <p class="text-sm font-semibold text-[var(--text-primary)]">
                      In-browser preview unavailable for {{ doc.fileType }}
                    </p>
                    <p class="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                      {{
                        previewInfo()?.message ||
                          'Office documents cannot be rendered safely inside an inline browser frame. Download the authenticated file to inspect it locally.'
                      }}
                    </p>

                    <div class="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left text-xs space-y-1.5">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[var(--text-muted)]">Filename</span>
                        <span class="truncate font-medium text-[var(--text-primary)]">{{ doc.originalFileName }}</span>
                      </div>
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[var(--text-muted)]">Size</span>
                        <span class="font-medium tabular-nums text-[var(--text-primary)]">{{ formatBytes(doc.fileSize) }}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      [disabled]="downloading()"
                      (click)="onDownload(doc)"
                      class="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      <svg lucideDownload [size]="14"></svg>
                      Download {{ doc.fileType }} File
                    </button>
                  </div>
                } @else if (previewInfo()?.previewMode === 'spreadsheet' && parsedWorkbook()) {
                  <app-spreadsheet-preview
                    class="w-full"
                    [workbook]="parsedWorkbook()!"
                    [zoom]="imageZoom()"
                    [expanded]="expandedPreview()"
                    (downloadRequested)="onDownload(doc)"
                  />
                } @else if (previewInfo()?.previewMode === 'docx' && parsedDocx()) {
                  <app-docx-preview
                    class="w-full"
                    [documentData]="parsedDocx()!"
                    [zoom]="imageZoom()"
                    [expanded]="expandedPreview()"
                  />
                } @else if (isPdf(doc) && safePreviewUrl()) {
                  <iframe
                    [src]="safePreviewUrl()"
                    class="w-full rounded-lg border border-[var(--border-subtle)] bg-white dark:bg-slate-900"
                    [class.h-[62vh]]="expandedPreview()"
                    [class.h-[460px]]="!expandedPreview()"
                    title="PDF Document Preview"
                  ></iframe>
                } @else if (rawObjectUrl()) {
                  <div class="flex max-h-[62vh] w-full items-center justify-center overflow-auto">
                    <img
                      [src]="rawObjectUrl()"
                      [alt]="doc.name"
                      class="rounded-lg border border-[var(--border-subtle)] bg-white dark:bg-slate-900 object-contain transition-transform duration-150"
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
  readonly canDelete = input<boolean>(false);
  readonly closed = output<void>();
  readonly deleteRequested = output<DocumentItem>();

  readonly downloading = signal(false);
  readonly previewLoading = signal(false);
  readonly previewError = signal<string | null>(null);
  readonly previewInfo = signal<DocumentPreviewInfo | null>(null);
  readonly rawObjectUrl = signal<string | null>(null);
  readonly safePreviewUrl = signal<SafeResourceUrl | null>(null);
  readonly parsedWorkbook = signal<ParsedWorkbook | null>(null);
  readonly parsedDocx = signal<ParsedDocxDocument | null>(null);
  readonly imageZoom = signal(100);
  readonly expandedPreview = signal(false);
  readonly checksumCopied = signal(false);

  readonly formatBytes = formatBytes;
  readonly formatDateTime = formatDateTime;
  readonly getInitials = getInitials;

  private previewSub?: Subscription;
  private copyTimer?: ReturnType<typeof setTimeout>;
  private previewLoadToken = 0;

  constructor() {
    effect(() => {
      const doc = this.document();
      const expand = this.startExpanded();

      // Use untracked() so reading/resetting preview signals never creates an effect re-trigger loop
      untracked(() => {
        this.resetPreviewState();
        this.expandedPreview.set(expand);

        if (doc) {
          this.loadPreview(doc);
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.previewLoadToken++;
    this.previewSub?.unsubscribe();
    this.revokePreviewUrl();
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.document()) {
      this.closeModal();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  copyChecksum(checksum: string): void {
    if (!checksum || !navigator?.clipboard?.writeText) {
      return;
    }
    navigator.clipboard.writeText(checksum).then(
      () => {
        this.checksumCopied.set(true);
        if (this.copyTimer) clearTimeout(this.copyTimer);
        this.copyTimer = setTimeout(() => this.checksumCopied.set(false), 2000);
      },
      () => {
        this.toast.error('Unable to copy checksum to clipboard.');
      }
    );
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

  isOfficePreviewReady(): boolean {
    const mode = this.previewInfo()?.previewMode;
    return (
      (mode === 'spreadsheet' && !!this.parsedWorkbook()) ||
      (mode === 'docx' && !!this.parsedDocx())
    );
  }

  supportsZoomControls(): boolean {
    const mode = this.previewInfo()?.previewMode;
    return (
      (mode === 'image' && !!this.rawObjectUrl()) ||
      (mode === 'spreadsheet' && !!this.parsedWorkbook()) ||
      (mode === 'docx' && !!this.parsedDocx() && !this.parsedDocx()!.isEmpty)
    );
  }

  loadingLabel(): string {
    const type = (this.document()?.fileType || '').toUpperCase();
    if (type === 'XLSX' || type === 'XLS') {
      return 'Parsing spreadsheet preview...';
    }
    if (type === 'DOCX') {
      return 'Rendering Word document preview...';
    }
    return 'Loading authenticated preview...';
  }

  reloadPreview(): void {
    const doc = this.document();
    if (doc) {
      this.resetPreviewState();
      this.loadPreview(doc);
    }
  }

  closeModal(): void {
    this.previewLoadToken++;
    this.previewSub?.unsubscribe();
    this.revokePreviewUrl();
    this.parsedWorkbook.set(null);
    this.parsedDocx.set(null);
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

  private resetPreviewState(): void {
    this.previewLoadToken++;
    this.previewSub?.unsubscribe();
    this.revokePreviewUrl();
    this.parsedWorkbook.set(null);
    this.parsedDocx.set(null);
    this.previewError.set(null);
    this.previewInfo.set(null);
    this.imageZoom.set(100);
    this.checksumCopied.set(false);
  }

  private loadPreview(doc: DocumentItem): void {
    const loadToken = ++this.previewLoadToken;
    let resolvedInfo: DocumentPreviewInfo | null = null;
    this.previewLoading.set(true);

    this.previewSub = this.documentService
      .getPreviewInfo(doc._id)
      .pipe(
        switchMap((info) => {
          resolvedInfo = info;
          this.previewInfo.set(info);
          if (!info.previewable || !info.previewUrl) {
            return of(null);
          }
          return this.documentService.previewDocument(info.previewUrl);
        })
      )
      .subscribe({
        next: (blob) => {
          if (loadToken !== this.previewLoadToken) {
            return;
          }

          if (!(blob instanceof Blob)) {
            this.previewLoading.set(false);
            return;
          }

          const mode = resolvedInfo?.previewMode;
          if (mode === 'spreadsheet' || mode === 'docx') {
            void this.parseOfficePreviewBlob(mode, blob, loadToken, doc.fileType);
            return;
          }

          const typedBlob =
            blob.type || !doc.mimeType ? blob : new Blob([blob], { type: doc.mimeType });
          const objectUrl = URL.createObjectURL(typedBlob);
          this.rawObjectUrl.set(objectUrl);
          this.safePreviewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl));
          this.previewLoading.set(false);
        },
        error: (err) => {
          if (loadToken !== this.previewLoadToken) {
            return;
          }
          this.previewLoading.set(false);
          this.previewError.set(extractApiErrorMessage(err, 'Unable to load preview'));
        },
      });
  }

  private async parseOfficePreviewBlob(
    mode: 'spreadsheet' | 'docx',
    blob: Blob,
    loadToken: number,
    fileType?: string
  ): Promise<void> {
    try {
      const buffer = await blob.arrayBuffer();
      if (loadToken !== this.previewLoadToken) return;

      if (mode === 'spreadsheet') {
        const workbook = await parseSpreadsheetWorkbook(buffer, fileType);
        if (loadToken !== this.previewLoadToken) return;
        this.parsedWorkbook.set(workbook);
      } else {
        const parsedDoc = await convertAndSanitizeDocx(buffer);
        if (loadToken !== this.previewLoadToken) return;
        this.parsedDocx.set(parsedDoc);
      }
    } catch (err: unknown) {
      if (loadToken !== this.previewLoadToken) return;
      const fallback =
        mode === 'spreadsheet'
          ? 'Unable to parse spreadsheet preview.'
          : 'Unable to render Word document preview.';
      this.previewError.set(err instanceof Error && err.message ? err.message : fallback);
    } finally {
      if (loadToken === this.previewLoadToken) {
        this.previewLoading.set(false);
      }
    }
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
