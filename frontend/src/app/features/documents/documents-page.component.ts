import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  LucideChevronLeft,
  LucideChevronRight,
  LucideDownload,
  LucideEye,
  LucideFileSearch,
  LucideFiles,
  LucideRefreshCw,
  LucideSearch,
  LucideTrash,
  LucideUpload,
} from '@lucide/angular';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { PaginationMeta } from '../../core/models/api.model';
import { Category } from '../../core/models/category.model';
import { DocumentItem, DocumentQueryParams } from '../../core/models/document.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { DocumentService } from '../../core/services/document.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DocumentDetailsModalComponent } from '../../shared/components/document-details-modal/document-details-modal.component';
import { FileTypeBadgeComponent } from '../../shared/components/file-type-badge/file-type-badge.component';
import { extractApiErrorMessage, formatBytes, formatDate } from '../../shared/utils/formatters';

@Component({
  selector: 'app-documents-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    FileTypeBadgeComponent,
    DocumentDetailsModalComponent,
    ConfirmDialogComponent,
    LucideSearch,
    LucideUpload,
    LucideEye,
    LucideFileSearch,
    LucideDownload,
    LucideTrash,
    LucideChevronLeft,
    LucideChevronRight,
    LucideFiles,
    LucideRefreshCw,
  ],
  template: `
    <div class="space-y-5">
      <!-- Filter Toolbar -->
      <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div class="grid grid-cols-1 gap-3 md:grid-cols-12">
          <!-- Search -->
          <div class="relative md:col-span-4">
            <svg
              lucideSearch
              [size]="16"
              class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-muted)]"
            ></svg>
            <input
              type="search"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search by title, description, filename, or uploader..."
              class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 pr-3.5 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <!-- Category Filter -->
          <div class="md:col-span-3">
            <select
              [ngModel]="selectedCategory()"
              (ngModelChange)="onCategoryChange($event)"
              class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Categories</option>
              @for (cat of categories(); track cat._id) {
                <option [value]="cat._id">{{ cat.name }}</option>
              }
            </select>
          </div>

          <!-- File Type Filter -->
          <div class="md:col-span-2">
            <select
              [ngModel]="selectedFileType()"
              (ngModelChange)="onFileTypeChange($event)"
              class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Formats</option>
              @for (ft of fileTypes; track ft) {
                <option [value]="ft">{{ ft }}</option>
              }
            </select>
          </div>

          <!-- Sort -->
          <div class="md:col-span-2">
            <select
              [ngModel]="sortKey()"
              (ngModelChange)="onSortChange($event)"
              class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="uploadedAt:desc">Newest First</option>
              <option value="uploadedAt:asc">Oldest First</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="name:desc">Name (Z–A)</option>
              <option value="fileSize:desc">Largest Size</option>
            </select>
          </div>

          <!-- Page Size -->
          <div class="md:col-span-1">
            <select
              [ngModel]="pageSize()"
              (ngModelChange)="onPageSizeChange($event)"
              class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2 text-sm text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option [ngValue]="10">10</option>
              <option [ngValue]="25">25</option>
              <option [ngValue]="50">50</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Content Area -->
      @if (loading()) {
        <div class="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="h-14 animate-pulse rounded-xl bg-[var(--bg-subtle)]"></div>
          }
        </div>
      } @else if (error()) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-rose-200 dark:border-rose-800/70 bg-[var(--bg-surface)] p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <button
            type="button"
            (click)="loadDocuments()"
            class="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="15"></svg>
            Retry
          </button>
        </div>
      } @else if (documents().length === 0) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideFiles [size]="24"></svg>
          </div>
          <h3 class="mt-4 text-base font-semibold text-[var(--text-primary)]">
            {{ hasActiveFilters() ? 'No matching documents found' : 'No documents uploaded yet' }}
          </h3>
          <p class="mt-1 max-w-sm text-sm text-[var(--text-muted)]">
            {{
              hasActiveFilters()
                ? 'Try clearing your search query or selecting a different category filter.'
                : 'Upload your first PDF, Word, Excel, or image file to get started.'
            }}
          </p>
          <div class="mt-5 flex items-center gap-3">
            @if (hasActiveFilters()) {
              <button
                type="button"
                (click)="resetFilters()"
                class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Clear Filters
              </button>
            }
            <a
              routerLink="/upload"
              class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <svg lucideUpload [size]="16"></svg>
              Upload Document
            </a>
          </div>
        </div>
      } @else {
        <!-- Desktop Table -->
        <div class="hidden overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:block">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th class="px-5 py-3.5">Document</th>
                  <th class="px-4 py-3.5">Type</th>
                  <th class="px-4 py-3.5">Category</th>
                  <th class="px-4 py-3.5">Uploaded By</th>
                  <th class="px-4 py-3.5">Date</th>
                  <th class="px-4 py-3.5">Size</th>
                  <th class="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                @for (doc of documents(); track doc._id) {
                  <tr class="hover:bg-[var(--bg-hover)] transition-colors">
                    <td class="px-5 py-3.5 max-w-[260px]">
                      <p class="truncate font-semibold text-[var(--text-primary)]">{{ doc.name }}</p>
                      <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.originalFileName }}</p>
                    </td>
                    <td class="px-4 py-3.5">
                      <app-file-type-badge [fileType]="doc.fileType" />
                    </td>
                    <td class="px-4 py-3.5">
                      <span class="inline-flex items-center rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                        {{ doc.category?.name || 'Uncategorized' }}
                      </span>
                    </td>
                    <td class="px-4 py-3.5 max-w-[180px]">
                      <p class="truncate font-medium text-[var(--text-primary)]">{{ doc.uploadedBy?.name || 'Unknown' }}</p>
                      @if (doc.uploadedBy?.email) {
                        <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.uploadedBy?.email }}</p>
                      }
                    </td>
                    <td class="px-4 py-3.5 whitespace-nowrap text-[var(--text-secondary)]">
                      {{ formatDate(doc.uploadedAt) }}
                    </td>
                    <td class="px-4 py-3.5 whitespace-nowrap text-[var(--text-secondary)]">
                      {{ formatBytes(doc.fileSize) }}
                    </td>
                    <td class="px-5 py-3.5 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="openDocument(doc, true)"
                          class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
                          title="Preview"
                        >
                          <svg lucideFileSearch [size]="15"></svg>
                        </button>
                        <button
                          type="button"
                          (click)="openDocument(doc, false)"
                          class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          title="View Details"
                        >
                          <svg lucideEye [size]="15"></svg>
                        </button>
                        <button
                          type="button"
                          [disabled]="downloadingId() === doc._id"
                          (click)="onDownload(doc)"
                          class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-400 disabled:opacity-50"
                          title="Download"
                        >
                          <svg lucideDownload [size]="15"></svg>
                        </button>
                        @if (canDelete(doc)) {
                          <button
                            type="button"
                            (click)="promptDelete(doc)"
                            class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-800/70 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                            title="Delete"
                          >
                            <svg lucideTrash [size]="15"></svg>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Mobile Cards -->
        <div class="space-y-3 md:hidden">
          @for (doc of documents(); track doc._id) {
            <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-[var(--text-primary)]">{{ doc.name }}</p>
                  <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.originalFileName }}</p>
                </div>
                <app-file-type-badge [fileType]="doc.fileType" />
              </div>

              <div class="grid grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                <div>
                  <span class="text-[var(--text-muted)]">Category:</span>
                  <span class="ml-1 font-medium text-[var(--text-primary)]">{{ doc.category?.name || 'Uncategorized' }}</span>
                </div>
                <div>
                  <span class="text-[var(--text-muted)]">Size:</span>
                  <span class="ml-1 font-medium text-[var(--text-primary)]">{{ formatBytes(doc.fileSize) }}</span>
                </div>
                <div class="col-span-2 truncate">
                  <span class="text-[var(--text-muted)]">Uploader:</span>
                  <span class="ml-1 font-medium text-[var(--text-primary)]">{{ doc.uploadedBy?.name || 'Unknown' }}</span>
                  @if (doc.uploadedBy?.email) {
                    <span class="text-[var(--text-muted)]"> ({{ doc.uploadedBy?.email }})</span>
                  }
                </div>
                <div class="col-span-2">
                  <span class="text-[var(--text-muted)]">Uploaded:</span>
                  <span class="ml-1 font-medium text-[var(--text-primary)]">{{ formatDate(doc.uploadedAt) }}</span>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  (click)="openDocument(doc, true)"
                  class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                >
                  <svg lucideFileSearch [size]="14"></svg>
                  Preview
                </button>
                <button
                  type="button"
                  (click)="openDocument(doc, false)"
                  class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                >
                  <svg lucideEye [size]="14"></svg>
                  Details
                </button>
                <button
                  type="button"
                  [disabled]="downloadingId() === doc._id"
                  (click)="onDownload(doc)"
                  class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50 disabled:opacity-50"
                >
                  <svg lucideDownload [size]="14"></svg>
                  Download
                </button>
                @if (canDelete(doc)) {
                  <button
                    type="button"
                    (click)="promptDelete(doc)"
                    class="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    <svg lucideTrash [size]="14"></svg>
                    Delete
                  </button>
                }
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (pagination(); as pageMeta) {
          <div class="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 sm:flex-row">
            <p class="text-xs text-[var(--text-muted)]">
              Showing page <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.currentPage }}</span>
              of <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.totalPages }}</span>
              ({{ pageMeta.totalRecords }} total {{ pageMeta.totalRecords === 1 ? 'document' : 'documents' }})
            </p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                [disabled]="!pageMeta.hasPrevPage"
                (click)="goToPage(pageMeta.currentPage - 1)"
                class="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <svg lucideChevronLeft [size]="14"></svg>
                Previous
              </button>
              <button
                type="button"
                [disabled]="!pageMeta.hasNextPage"
                (click)="goToPage(pageMeta.currentPage + 1)"
                class="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
                <svg lucideChevronRight [size]="14"></svg>
              </button>
            </div>
          </div>
        }
      }
    </div>

    <app-document-details-modal
      [document]="selectedDocument()"
      [startExpanded]="expandPreviewModal()"
      (closed)="selectedDocument.set(null)"
    />

    <app-confirm-dialog
      [open]="!!docToDelete()"
      title="Delete Document"
      [message]="deleteConfirmMessage()"
      confirmLabel="Delete Document"
      variant="danger"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="docToDelete.set(null)"
    />
  `,
})
export class DocumentsPageComponent implements OnInit, OnDestroy {
  private readonly documentService = inject(DocumentService);
  private readonly categoryService = inject(CategoryService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  private readonly searchInput$ = new Subject<string>();
  private searchSub?: Subscription;

  readonly documents = signal<DocumentItem[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly pagination = signal<PaginationMeta | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly searchTerm = signal('');
  readonly selectedCategory = signal('');
  readonly selectedFileType = signal('');
  readonly sortKey = signal('uploadedAt:desc');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly fileTypes = ['PDF', 'DOC', 'DOCX', 'XLS', 'XLSX', 'PNG', 'JPG', 'JPEG'];

  readonly selectedDocument = signal<DocumentItem | null>(null);
  readonly expandPreviewModal = signal(false);
  readonly docToDelete = signal<DocumentItem | null>(null);
  readonly deleting = signal(false);
  readonly downloadingId = signal<string | null>(null);

  readonly formatBytes = formatBytes;
  readonly formatDate = formatDate;

  ngOnInit(): void {
    this.loadCategories();

    this.searchSub = this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.currentPage.set(1);
        this.loadDocuments();
      });

    this.route.queryParams.subscribe((params) => {
      const initialSearch = typeof params['search'] === 'string' ? params['search'] : '';
      this.searchTerm.set(initialSearch);
      this.currentPage.set(1);
      this.loadDocuments();
    });
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }

  openDocument(doc: DocumentItem, expandPreview = false): void {
    this.expandPreviewModal.set(expandPreview);
    this.selectedDocument.set(doc);
  }

  hasActiveFilters(): boolean {
    return !!this.searchTerm().trim() || !!this.selectedCategory() || !!this.selectedFileType();
  }

  canDelete(doc: DocumentItem): boolean {
    if (this.authService.isAdmin()) return true;
    const currentUserId = this.authService.currentUser()?._id;
    return !!currentUserId && doc.uploadedBy?._id === currentUserId;
  }

  onSearchChange(value: string): void {
    this.searchInput$.next(value);
  }

  onCategoryChange(value: string): void {
    this.selectedCategory.set(value);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  onFileTypeChange(value: string): void {
    this.selectedFileType.set(value);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  onSortChange(value: string): void {
    this.sortKey.set(value);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  onPageSizeChange(value: number): void {
    this.pageSize.set(Number(value) || 10);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadDocuments();
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.selectedCategory.set('');
    this.selectedFileType.set('');
    this.currentPage.set(1);
    this.loadDocuments();
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (cats) => this.categories.set(cats),
      error: () => {},
    });
  }

  loadDocuments(): void {
    this.loading.set(true);
    this.error.set(null);

    const [sortBy, order] = this.sortKey().split(':') as [
      DocumentQueryParams['sortBy'],
      DocumentQueryParams['order'],
    ];

    this.documentService
      .getDocuments({
        search: this.searchTerm(),
        category: this.selectedCategory(),
        fileType: this.selectedFileType(),
        sortBy,
        order,
        page: this.currentPage(),
        limit: this.pageSize(),
      })
      .subscribe({
        next: (res) => {
          this.documents.set(res.data);
          this.pagination.set(res.pagination);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(extractApiErrorMessage(err, 'Failed to load documents.'));
        },
      });
  }

  onDownload(doc: DocumentItem): void {
    this.downloadingId.set(doc._id);
    this.documentService.downloadDocument(doc._id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = window.document.createElement('a');
        anchor.href = url;
        anchor.download = doc.originalFileName || `${doc.name}.${doc.fileType.toLowerCase()}`;
        anchor.click();
        URL.revokeObjectURL(url);
        this.downloadingId.set(null);
      },
      error: (err) => {
        this.downloadingId.set(null);
        this.toast.error(extractApiErrorMessage(err, 'Unable to download document.'));
      },
    });
  }

  promptDelete(doc: DocumentItem): void {
    this.docToDelete.set(doc);
  }

  deleteConfirmMessage(): string {
    const doc = this.docToDelete();
    return doc
      ? `Are you sure you want to permanently delete "${doc.name}"? This removes the file from both Cloudinary and MongoDB.`
      : '';
  }

  confirmDelete(): void {
    const doc = this.docToDelete();
    if (!doc) return;

    this.deleting.set(true);
    this.documentService.deleteDocument(doc._id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.docToDelete.set(null);
        this.toast.success(`"${doc.name}" has been deleted.`);
        if (this.documents().length === 1 && this.currentPage() > 1) {
          this.currentPage.update((p) => p - 1);
        }
        this.loadDocuments();
      },
      error: (err) => {
        this.deleting.set(false);
        this.toast.error(extractApiErrorMessage(err, 'Failed to delete document.'));
      },
    });
  }
}
