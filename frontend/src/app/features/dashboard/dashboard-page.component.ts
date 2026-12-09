import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideCalendar,
  LucideEye,
  LucideFileSearch,
  LucideFiles,
  LucideFileText,
  LucideFolder,
  LucideHardDrive,
  LucideRefreshCw,
  LucideUpload,
} from '@lucide/angular';
import { DashboardStats } from '../../core/models/dashboard.model';
import { DocumentItem } from '../../core/models/document.model';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { DocumentDetailsModalComponent } from '../../shared/components/document-details-modal/document-details-modal.component';
import { FileTypeBadgeComponent } from '../../shared/components/file-type-badge/file-type-badge.component';
import { extractApiErrorMessage, formatBytes, formatDate } from '../../shared/utils/formatters';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    FileTypeBadgeComponent,
    DocumentDetailsModalComponent,
    LucideFiles,
    LucideCalendar,
    LucideFolder,
    LucideHardDrive,
    LucideUpload,
    LucideRefreshCw,
    LucideEye,
    LucideFileSearch,
    LucideFileText,
  ],
  template: `
    <div class="space-y-6">
      <!-- Welcome Banner -->
      <div class="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 class="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Welcome back, {{ authService.currentUser()?.name || 'User' }}
          </h2>
          <p class="mt-1 text-sm text-[var(--text-muted)]">
            Real-time overview of your organization's cloud document repository.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <a
            routerLink="/documents"
            class="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <svg lucideFiles [size]="16"></svg>
            <span>View All Documents</span>
          </a>
          <a
            routerLink="/upload"
            class="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <svg lucideUpload [size]="16"></svg>
            <span>Quick Upload</span>
          </a>
        </div>
      </div>

      @if (loading()) {
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          @for (item of [1, 2, 3, 4]; track item) {
            <div class="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"></div>
          }
        </div>
      } @else if (error()) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-rose-200 dark:border-rose-800/70 bg-[var(--bg-surface)] p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <button
            type="button"
            (click)="loadStats()"
            class="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="15"></svg>
            Retry
          </button>
        </div>
      } @else if (stats(); as data) {
        <!-- 4 Statistic Cards -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Documents
              </span>
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <svg lucideFiles [size]="18"></svg>
              </div>
            </div>
            <p class="mt-3 text-2xl font-bold text-[var(--text-primary)]">{{ data.totalDocuments }}</p>
            <p class="mt-1 text-xs text-[var(--text-muted)]">Stored securely in Cloudinary</p>
          </div>

          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Uploaded This Month
              </span>
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <svg lucideCalendar [size]="18"></svg>
              </div>
            </div>
            <p class="mt-3 text-2xl font-bold text-[var(--text-primary)]">{{ data.documentsThisMonth }}</p>
            <p class="mt-1 text-xs text-[var(--text-muted)]">Current calendar month</p>
          </div>

          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Categories
              </span>
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <svg lucideFolder [size]="18"></svg>
              </div>
            </div>
            <p class="mt-3 text-2xl font-bold text-[var(--text-primary)]">{{ data.totalCategories }}</p>
            <p class="mt-1 text-xs text-[var(--text-muted)]">Active document classifications</p>
          </div>

          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Storage Used
              </span>
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <svg lucideHardDrive [size]="18"></svg>
              </div>
            </div>
            <p class="mt-3 text-2xl font-bold text-[var(--text-primary)]">{{ formatBytes(data.totalStorageUsed) }}</p>
            <p class="mt-1 text-xs text-[var(--text-muted)]">Cumulative file size</p>
          </div>
        </div>

        <!-- Recent Documents + Category Distribution -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <!-- Recently Uploaded Documents -->
          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-2">
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h3 class="text-base font-semibold text-[var(--text-primary)]">Recently Uploaded Documents</h3>
                <p class="text-xs text-[var(--text-muted)]">Latest files added to the repository</p>
              </div>
              <a routerLink="/documents" class="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                View all
              </a>
            </div>

            @if (data.recentlyUploadedDocuments.length === 0) {
              <div class="flex flex-col items-center justify-center p-10 text-center">
                <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                  <svg lucideFileText [size]="22"></svg>
                </div>
                <p class="mt-3 text-sm font-medium text-[var(--text-primary)]">No documents uploaded yet</p>
                <p class="mt-1 text-xs text-[var(--text-muted)]">Upload your first file to see recent activity here.</p>
                <a
                  routerLink="/upload"
                  class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <svg lucideUpload [size]="14"></svg>
                  Upload Document
                </a>
              </div>
            } @else {
              <div class="divide-y divide-[var(--border-subtle)]">
                @for (doc of data.recentlyUploadedDocuments; track doc._id) {
                  <div class="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[var(--bg-hover)]">
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2.5">
                        <p class="truncate text-sm font-medium text-[var(--text-primary)]">{{ doc.name }}</p>
                        <app-file-type-badge [fileType]="doc.fileType" />
                      </div>
                      <p class="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                        {{ doc.category?.name || 'Uncategorized' }} ·
                        {{ doc.uploadedBy?.name || 'Unknown' }} ·
                        {{ formatDate(doc.uploadedAt) }} ·
                        {{ formatBytes(doc.fileSize) }}
                      </p>
                    </div>
                    <div class="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        (click)="openDocument(doc, true)"
                        class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                      >
                        <svg lucideFileSearch [size]="14"></svg>
                        Preview
                      </button>
                      <button
                        type="button"
                        (click)="openDocument(doc, false)"
                        class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                      >
                        <svg lucideEye [size]="14"></svg>
                        Details
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Category Distribution -->
          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div class="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <h3 class="text-base font-semibold text-[var(--text-primary)]">Category Distribution</h3>
                <p class="text-xs text-[var(--text-muted)]">Document count by category</p>
              </div>
              @if (authService.isAdmin()) {
                <a routerLink="/categories" class="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                  Manage
                </a>
              }
            </div>

            @if (data.categoryDistribution.length === 0) {
              <p class="py-8 text-center text-sm text-[var(--text-muted)]">No categories configured.</p>
            } @else {
              <div class="mt-4 space-y-4">
                @for (cat of data.categoryDistribution; track cat._id) {
                  <div>
                    <div class="flex items-center justify-between text-sm">
                      <span class="font-medium text-[var(--text-secondary)]">{{ cat.name }}</span>
                      <span class="text-xs font-medium text-[var(--text-muted)]">
                        {{ cat.count }} {{ cat.count === 1 ? 'doc' : 'docs' }} · {{ formatBytes(cat.totalSize) }}
                      </span>
                    </div>
                    <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        class="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                        [style.width.%]="getPercentage(cat.count, data.totalDocuments)"
                      ></div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>

    <app-document-details-modal
      [document]="selectedDocument()"
      [startExpanded]="expandPreviewModal()"
      (closed)="selectedDocument.set(null)"
    />
  `,
})
export class DashboardPageComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly stats = signal<DashboardStats | null>(null);
  readonly selectedDocument = signal<DocumentItem | null>(null);
  readonly expandPreviewModal = signal(false);

  readonly formatBytes = formatBytes;
  readonly formatDate = formatDate;

  openDocument(doc: DocumentItem, expandPreview = false): void {
    this.expandPreviewModal.set(expandPreview);
    this.selectedDocument.set(doc);
  }

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.loading.set(true);
    this.error.set(null);
    this.dashboardService.getStats().subscribe({
      next: (data) => {
        this.stats.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractApiErrorMessage(err, 'Failed to load dashboard statistics.'));
      },
    });
  }

  getPercentage(count: number, total: number): number {
    if (!total || total <= 0) return 0;
    return Math.round((count / total) * 100);
  }
}
