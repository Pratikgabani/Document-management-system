import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  LucideChevronLeft,
  LucideChevronRight,
  LucideCopy,
  LucideDownload,
  LucideEllipsis,
  LucideEye,
  LucideFileSearch,
  LucideFolderOpen,
  LucideLayoutGrid,
  LucideList,
  LucideRefreshCw,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideTrash,
  LucideUpload,
  LucideX,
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
import { FileTypeIconComponent } from '../../shared/components/file-type-icon/file-type-icon.component';
import { extractApiErrorMessage, formatBytes, formatDate } from '../../shared/utils/formatters';

export type MyDocumentsViewMode = 'list' | 'grid';

@Component({
  selector: 'app-my-documents-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    FileTypeBadgeComponent,
    FileTypeIconComponent,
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
    LucideFolderOpen,
    LucideLayoutGrid,
    LucideList,
    LucideRefreshCw,
    LucideEllipsis,
    LucideCopy,
    LucideX,
    LucideSlidersHorizontal,
  ],
  template: `
    <div class="dms-page-enter space-y-5">
      <!-- Page Header -->
      <div class="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              My Documents
            </h2>
            @if (pagination(); as pageMeta) {
              <span class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                {{ pageMeta.totalRecords }} {{ pageMeta.totalRecords === 1 ? 'file' : 'files' }}
              </span>
            }
          </div>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            View, search, preview, download, and manage documents uploaded by your account.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- View Mode Switcher -->
          <div
            role="group"
            aria-label="Document layout view"
            class="inline-flex h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 shadow-xs"
          >
            <button
              type="button"
              [attr.aria-pressed]="viewMode() === 'list'"
              (click)="viewMode.set('list')"
              class="inline-flex h-7.5 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors"
              [class]="
                viewMode() === 'list'
                  ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              "
              aria-label="List view"
              title="List view"
            >
              <svg lucideList [size]="14"></svg>
              <span class="hidden sm:inline">List</span>
            </button>
            <button
              type="button"
              [attr.aria-pressed]="viewMode() === 'grid'"
              (click)="viewMode.set('grid')"
              class="inline-flex h-7.5 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors"
              [class]="
                viewMode() === 'grid'
                  ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              "
              aria-label="Grid view"
              title="Grid view"
            >
              <svg lucideLayoutGrid [size]="14"></svg>
              <span class="hidden sm:inline">Grid</span>
            </button>
          </div>

          <button
            type="button"
            (click)="loadDocuments()"
            [disabled]="loading()"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
            aria-label="Refresh my documents"
          >
            <svg lucideRefreshCw [size]="14" [class.animate-spin]="loading()"></svg>
            <span class="hidden sm:inline">Refresh</span>
          </button>

          <a
            [routerLink]="['/upload']"
            [queryParams]="{ returnTo: 'my-documents' }"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <svg lucideUpload [size]="15"></svg>
            <span>Upload Document</span>
          </a>
        </div>
      </div>

      <!-- Filter & Sort Toolbar -->
      <div class="dms-surface-card rounded-xl p-3.5">
        <div class="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <!-- Search -->
          <div class="relative md:col-span-4">
            <svg
              lucideSearch
              [size]="15"
              class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
            ></svg>
            <input
              type="search"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search by document name..."
              aria-label="Search my documents"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pr-8 pl-9 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            @if (searchTerm()) {
              <button
                type="button"
                (click)="clearSearch()"
                class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                aria-label="Clear search"
              >
                <svg lucideX [size]="14"></svg>
              </button>
            }
          </div>

          <!-- Category Filter -->
          <div class="md:col-span-3">
            <select
              [ngModel]="selectedCategory()"
              (ngModelChange)="onCategoryChange($event)"
              aria-label="Filter by category"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
              aria-label="Filter by file format"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Formats</option>
              @for (ft of fileTypes; track ft) {
                <option [value]="ft">{{ ft }}</option>
              }
            </select>
          </div>

          <!-- Sort Order -->
          <div class="md:col-span-2">
            <select
              [ngModel]="sortOrder()"
              (ngModelChange)="onSortChange($event)"
              aria-label="Sort by upload date"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>

          <!-- Page Size -->
          <div class="md:col-span-1">
            <select
              [ngModel]="pageSize()"
              (ngModelChange)="onPageSizeChange($event)"
              aria-label="Items per page"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-[13px] tabular-nums text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option [ngValue]="12">12</option>
              <option [ngValue]="24">24</option>
              <option [ngValue]="48">48</option>
            </select>
          </div>
        </div>

        @if (hasActiveFilters()) {
          <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
            <span class="inline-flex items-center gap-1 font-medium text-[var(--text-muted)]">
              <svg lucideSlidersHorizontal [size]="12"></svg>
              Active filters:
            </span>
            @if (searchTerm().trim()) {
              <button
                type="button"
                (click)="clearSearch()"
                class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span>Search: "{{ searchTerm().trim() }}"</span>
                <svg lucideX [size]="11"></svg>
              </button>
            }
            @if (selectedCategory()) {
              <button
                type="button"
                (click)="onCategoryChange('')"
                class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span>Category: {{ selectedCategoryName() }}</span>
                <svg lucideX [size]="11"></svg>
              </button>
            }
            @if (selectedFileType()) {
              <button
                type="button"
                (click)="onFileTypeChange('')"
                class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span>Format: {{ selectedFileType() }}</span>
                <svg lucideX [size]="11"></svg>
              </button>
            }
            <button
              type="button"
              (click)="resetFilters()"
              class="ml-auto font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Reset all
            </button>
          </div>
        }
      </div>

      <!-- Content Area -->
      @if (loading()) {
        @if (viewMode() === 'grid') {
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            @for (card of [1, 2, 3, 4, 5, 6]; track card) {
              <div class="dms-surface-card space-y-4 rounded-xl p-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div class="h-10 w-10 animate-pulse rounded-lg bg-[var(--bg-subtle)]"></div>
                    <div class="space-y-1.5">
                      <div class="h-4 w-36 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                      <div class="h-3 w-24 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                    </div>
                  </div>
                  <div class="h-5 w-12 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                </div>
                <div class="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <div class="h-4 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                  <div class="h-4 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                  <div class="h-4 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                </div>
              </div>
            }
          </div>
        } @else {
          <div class="dms-surface-card space-y-2.5 rounded-xl p-4">
            @for (row of [1, 2, 3, 4, 5]; track row) {
              <div class="flex items-center gap-4 rounded-lg border border-[var(--border-subtle)] p-3">
                <div class="h-8 w-8 animate-pulse rounded-lg bg-[var(--bg-subtle)]"></div>
                <div class="flex-1 space-y-1.5">
                  <div class="h-3.5 w-48 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                  <div class="h-3 w-32 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                </div>
                <div class="hidden h-5 w-16 animate-pulse rounded bg-[var(--bg-subtle)] sm:block"></div>
                <div class="hidden h-5 w-20 animate-pulse rounded bg-[var(--bg-subtle)] md:block"></div>
              </div>
            }
          </div>
        }
      } @else if (error()) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl border-rose-200 dark:border-rose-800/70 p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">
            Check your connection or retry loading your documents.
          </p>
          <button
            type="button"
            (click)="loadDocuments()"
            class="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 text-[13px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="14"></svg>
            Retry
          </button>
        </div>
      } @else if (documents().length === 0) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideFolderOpen [size]="22"></svg>
          </div>
          <h3 class="mt-4 text-[15px] font-semibold text-[var(--text-primary)]">
            {{ hasActiveFilters() ? 'No matching documents found' : 'You have not uploaded any documents yet' }}
          </h3>
          <p class="mt-1 max-w-sm text-[13px] text-[var(--text-muted)]">
            {{
              hasActiveFilters()
                ? 'Try clearing your search term or selecting a different category or format.'
                : 'Upload your first PDF, Word, Excel, or image file and manage it here.'
            }}
          </p>
          <div class="mt-5 flex items-center gap-2.5">
            @if (hasActiveFilters()) {
              <button
                type="button"
                (click)="resetFilters()"
                class="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Clear Filters
              </button>
            }
            <a
              [routerLink]="['/upload']"
              [queryParams]="{ returnTo: 'my-documents' }"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white hover:bg-blue-700"
            >
              <svg lucideUpload [size]="15"></svg>
              Upload Document
            </a>
          </div>
        </div>
      } @else {
        @if (viewMode() === 'grid') {
          <!-- Grid View -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            @for (doc of documents(); track doc._id) {
              <div class="dms-surface-card flex flex-col justify-between rounded-xl p-4 transition-colors hover:border-[var(--border-strong)]">
                <div class="space-y-3">
                  <div class="flex items-start justify-between gap-2.5">
                    <div class="flex min-w-0 items-center gap-3">
                      <app-file-type-icon [fileType]="doc.fileType" size="md" />
                      <div class="min-w-0">
                        <button
                          type="button"
                          (click)="openDocument(doc, true)"
                          class="block max-w-full truncate text-left text-[14px] font-semibold text-[var(--text-primary)] hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          {{ doc.name }}
                        </button>
                        <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.originalFileName }}</p>
                      </div>
                    </div>
                    <app-file-type-badge [fileType]="doc.fileType" />
                  </div>

                  <div class="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                    <div>
                      <span class="block text-[11px] text-[var(--text-muted)]">Category</span>
                      <span class="mt-0.5 inline-flex max-w-full items-center truncate rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {{ doc.category?.name || 'Uncategorized' }}
                      </span>
                    </div>
                    <div>
                      <span class="block text-[11px] text-[var(--text-muted)]">File Size</span>
                      <span class="mt-0.5 block font-medium tabular-nums text-[var(--text-primary)]">
                        {{ formatBytes(doc.fileSize) }}
                      </span>
                    </div>
                    <div class="col-span-2">
                      <span class="text-[11px] text-[var(--text-muted)]">Uploaded:</span>
                      <span class="ml-1 font-medium tabular-nums text-[var(--text-secondary)]">
                        {{ formatDate(doc.uploadedAt) }}
                      </span>
                    </div>
                  </div>
                </div>

                <div class="mt-4 flex flex-wrap items-center justify-end gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    (click)="openDocument(doc, true)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
                    title="Preview document"
                  >
                    <svg lucideFileSearch [size]="13"></svg>
                    Preview
                  </button>
                  <button
                    type="button"
                    [disabled]="downloadingId() === doc._id"
                    (click)="onDownload(doc)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-400 disabled:opacity-50"
                    title="Download document"
                  >
                    <svg lucideDownload [size]="13"></svg>
                    Download
                  </button>
                  @if (canDelete(doc)) {
                    <button
                      type="button"
                      (click)="promptDelete(doc)"
                      class="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
                      title="Delete document"
                    >
                      <svg lucideTrash [size]="13"></svg>
                      Delete
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        } @else {
          <!-- List View: Desktop Table -->
          <div class="dms-surface-card hidden rounded-xl md:block">
            <div class="overflow-x-auto lg:overflow-visible">
              <table class="w-full text-left text-[13.5px]">
                <thead class="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th class="rounded-tl-xl px-4 py-3">Document</th>
                    <th class="px-3.5 py-3">Type</th>
                    <th class="px-3.5 py-3">Category</th>
                    <th class="px-3.5 py-3">Uploaded</th>
                    <th class="px-3.5 py-3">Size</th>
                    <th class="rounded-tr-xl px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[var(--border-subtle)]">
                  @for (doc of documents(); track doc._id; let idx = $index) {
                    <tr class="group transition-colors hover:bg-[var(--bg-hover)]">
                      <td class="max-w-[300px] px-4 py-3">
                        <div class="flex items-center gap-3">
                          <app-file-type-icon [fileType]="doc.fileType" size="md" />
                          <div class="min-w-0">
                            <button
                              type="button"
                              (click)="openDocument(doc, true)"
                              class="block max-w-full truncate text-left font-semibold text-[var(--text-primary)] hover:text-blue-600 dark:hover:text-blue-400"
                            >
                              {{ doc.name }}
                            </button>
                            <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.originalFileName }}</p>
                          </div>
                        </div>
                      </td>
                      <td class="px-3.5 py-3">
                        <app-file-type-badge [fileType]="doc.fileType" />
                      </td>
                      <td class="px-3.5 py-3">
                        <span class="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          {{ doc.category?.name || 'Uncategorized' }}
                        </span>
                      </td>
                      <td class="whitespace-nowrap px-3.5 py-3 text-xs tabular-nums text-[var(--text-secondary)]">
                        {{ formatDate(doc.uploadedAt) }}
                      </td>
                      <td class="whitespace-nowrap px-3.5 py-3 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                        {{ formatBytes(doc.fileSize) }}
                      </td>
                      <td class="relative whitespace-nowrap px-4 py-3 text-right">
                        <div class="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            (click)="openDocument(doc, true)"
                            class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-400"
                            title="Preview"
                            aria-label="Preview document"
                          >
                            <svg lucideFileSearch [size]="15"></svg>
                          </button>
                          <button
                            type="button"
                            [disabled]="downloadingId() === doc._id"
                            (click)="onDownload(doc)"
                            class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/60 dark:hover:text-blue-400 disabled:opacity-50"
                            title="Download"
                            aria-label="Download document"
                          >
                            <svg lucideDownload [size]="15"></svg>
                          </button>

                          <div class="relative inline-block text-left">
                            <button
                              type="button"
                              (click)="toggleRowMenu($event, doc._id)"
                              [attr.aria-expanded]="openMenuId() === doc._id"
                              aria-haspopup="menu"
                              aria-label="More document actions"
                              class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                              title="More actions"
                            >
                              <svg lucideEllipsis [size]="15"></svg>
                            </button>

                            @if (openMenuId() === doc._id) {
                              <div
                                role="menu"
                                (click)="$event.stopPropagation()"
                                class="dms-popover-panel absolute right-0 z-30 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-1.5 text-left"
                                [class]="
                                  idx >= documents().length - 2 && documents().length > 2
                                    ? 'bottom-full mb-1.5'
                                    : 'top-full mt-1.5'
                                "
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  (click)="openDocument(doc, true); openMenuId.set(null)"
                                  class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                >
                                  <svg lucideFileSearch [size]="14"></svg>
                                  <span>Preview Document</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  (click)="openDocument(doc, false); openMenuId.set(null)"
                                  class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                >
                                  <svg lucideEye [size]="14"></svg>
                                  <span>View Details</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  (click)="copyChecksum(doc); openMenuId.set(null)"
                                  class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                                >
                                  <svg lucideCopy [size]="14"></svg>
                                  <span>Copy Checksum</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  [disabled]="downloadingId() === doc._id"
                                  (click)="onDownload(doc); openMenuId.set(null)"
                                  class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
                                >
                                  <svg lucideDownload [size]="14"></svg>
                                  <span>Download File</span>
                                </button>

                                @if (canDelete(doc)) {
                                  <div class="my-1 border-t border-[var(--border-subtle)]"></div>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    (click)="promptDelete(doc); openMenuId.set(null)"
                                    class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                  >
                                    <svg lucideTrash [size]="14"></svg>
                                    <span>Delete Document</span>
                                  </button>
                                }
                              </div>
                            }
                          </div>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <!-- List View: Mobile Cards -->
          <div class="space-y-3 md:hidden">
            @for (doc of documents(); track doc._id) {
              <div class="dms-surface-card space-y-3 rounded-xl p-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex min-w-0 items-center gap-2.5">
                    <app-file-type-icon [fileType]="doc.fileType" size="md" />
                    <div class="min-w-0">
                      <button
                        type="button"
                        (click)="openDocument(doc, true)"
                        class="block max-w-full truncate text-left text-sm font-semibold text-[var(--text-primary)]"
                      >
                        {{ doc.name }}
                      </button>
                      <p class="truncate text-xs text-[var(--text-muted)]">{{ doc.originalFileName }}</p>
                    </div>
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
                    <span class="ml-1 font-medium tabular-nums text-[var(--text-primary)]">{{ formatBytes(doc.fileSize) }}</span>
                  </div>
                  <div class="col-span-2">
                    <span class="text-[var(--text-muted)]">Uploaded:</span>
                    <span class="ml-1 font-medium tabular-nums text-[var(--text-primary)]">{{ formatDate(doc.uploadedAt) }}</span>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    (click)="openDocument(doc, true)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                  >
                    <svg lucideFileSearch [size]="13"></svg>
                    Preview
                  </button>
                  <button
                    type="button"
                    (click)="openDocument(doc, false)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  >
                    <svg lucideEye [size]="13"></svg>
                    Details
                  </button>
                  <button
                    type="button"
                    [disabled]="downloadingId() === doc._id"
                    (click)="onDownload(doc)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50 disabled:opacity-50"
                  >
                    <svg lucideDownload [size]="13"></svg>
                    Download
                  </button>
                  @if (canDelete(doc)) {
                    <button
                      type="button"
                      (click)="promptDelete(doc)"
                      class="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <svg lucideTrash [size]="13"></svg>
                      Delete
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }

        <!-- Pagination -->
        @if (pagination(); as pageMeta) {
          <div class="dms-surface-card flex flex-col items-center justify-between gap-3 rounded-xl px-4 py-3 sm:flex-row">
            <p class="text-xs tabular-nums text-[var(--text-muted)]">
              Showing page <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.currentPage }}</span>
              of <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.totalPages }}</span>
              ({{ pageMeta.totalRecords }} total {{ pageMeta.totalRecords === 1 ? 'document' : 'documents' }})
            </p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                [disabled]="!pageMeta.hasPrevPage"
                (click)="goToPage(pageMeta.currentPage - 1)"
                class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <svg lucideChevronLeft [size]="14"></svg>
                Previous
              </button>
              <button
                type="button"
                [disabled]="!pageMeta.hasNextPage"
                (click)="goToPage(pageMeta.currentPage + 1)"
                class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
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
      [canDelete]="selectedDocument() ? canDelete(selectedDocument()!) : false"
      (deleteRequested)="selectedDocument.set(null); promptDelete($event)"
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
export class MyDocumentsPageComponent implements OnInit, OnDestroy {
  private readonly documentService = inject(DocumentService);
  private readonly categoryService = inject(CategoryService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  private readonly searchInput$ = new Subject<string>();
  private searchSub?: Subscription;
  private uploadSub?: Subscription;

  readonly documents = signal<DocumentItem[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly pagination = signal<PaginationMeta | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly viewMode = signal<MyDocumentsViewMode>('list');
  readonly searchTerm = signal('');
  readonly selectedCategory = signal('');
  readonly selectedFileType = signal('');
  readonly sortOrder = signal<'desc' | 'asc'>('desc');
  readonly currentPage = signal(1);
  readonly pageSize = signal(12);

  readonly fileTypes = ['PDF', 'DOC', 'DOCX', 'XLS', 'XLSX', 'PNG', 'JPG', 'JPEG'];

  readonly selectedDocument = signal<DocumentItem | null>(null);
  readonly expandPreviewModal = signal(false);
  readonly docToDelete = signal<DocumentItem | null>(null);
  readonly deleting = signal(false);
  readonly downloadingId = signal<string | null>(null);
  readonly openMenuId = signal<string | null>(null);

  readonly selectedCategoryName = computed(() => {
    const id = this.selectedCategory();
    if (!id) return '';
    return this.categories().find((c) => c._id === id)?.name || 'Selected Category';
  });

  readonly formatBytes = formatBytes;
  readonly formatDate = formatDate;

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.openMenuId()) {
      this.openMenuId.set(null);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.openMenuId()) {
      this.openMenuId.set(null);
    }
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadDocuments();

    this.searchSub = this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.currentPage.set(1);
        this.loadDocuments();
      });

    this.uploadSub = this.documentService.documentUploaded$.subscribe(() => {
      this.currentPage.set(1);
      this.sortOrder.set('desc');
      this.loadDocuments();
    });
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
    this.uploadSub?.unsubscribe();
  }

  toggleRowMenu(event: Event, docId: string): void {
    event.stopPropagation();
    this.openMenuId.update((current) => (current === docId ? null : docId));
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

  clearSearch(): void {
    this.searchTerm.set('');
    this.currentPage.set(1);
    this.loadDocuments();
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
    this.sortOrder.set(value === 'asc' ? 'asc' : 'desc');
    this.currentPage.set(1);
    this.loadDocuments();
  }

  onPageSizeChange(value: number): void {
    this.pageSize.set(Number(value) || 12);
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
    this.openMenuId.set(null);

    const order: DocumentQueryParams['order'] = this.sortOrder();

    this.documentService
      .getMyDocuments({
        search: this.searchTerm(),
        category: this.selectedCategory(),
        fileType: this.selectedFileType(),
        sortBy: 'uploadedAt',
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
          this.error.set(extractApiErrorMessage(err, 'Failed to load your documents.'));
        },
      });
  }

  copyChecksum(doc: DocumentItem): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(doc.checksum).then(
        () => this.toast.info('SHA-256 checksum copied to clipboard.'),
        () => this.toast.error('Unable to copy checksum.')
      );
    }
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
