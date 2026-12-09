import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideActivity,
  LucideArrowRight,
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
import { AuditLogItem, getAuditActionLabel } from '../../core/models/audit-log.model';
import { DashboardStats } from '../../core/models/dashboard.model';
import { DocumentItem } from '../../core/models/document.model';
import { AuditLogService } from '../../core/services/audit-log.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { DocumentService } from '../../core/services/document.service';
import { ToastService } from '../../core/services/toast.service';
import { ActivityLogDetailsModalComponent } from '../../shared/components/activity-log-details-modal/activity-log-details-modal.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { DocumentDetailsModalComponent } from '../../shared/components/document-details-modal/document-details-modal.component';
import { FileTypeBadgeComponent } from '../../shared/components/file-type-badge/file-type-badge.component';
import { FileTypeIconComponent } from '../../shared/components/file-type-icon/file-type-icon.component';
import {
  extractApiErrorMessage,
  formatBytes,
  formatDate,
  formatDateTime,
  getInitials,
} from '../../shared/utils/formatters';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    FileTypeBadgeComponent,
    FileTypeIconComponent,
    DocumentDetailsModalComponent,
    ActivityLogDetailsModalComponent,
    ConfirmDialogComponent,
    LucideActivity,
    LucideFiles,
    LucideCalendar,
    LucideFolder,
    LucideHardDrive,
    LucideUpload,
    LucideRefreshCw,
    LucideEye,
    LucideFileSearch,
    LucideFileText,
    LucideArrowRight,
  ],
  template: `
    <div class="dms-page-enter space-y-6">
      <!-- Compact SaaS Overview Header -->
      <div class="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Repository Overview
          </p>
          <h2 class="mt-1 text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[22px]">
            Welcome back, {{ authService.currentUser()?.name || 'User' }}
          </h2>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Live metrics, recent uploads, and storage allocation across your workspace.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="refreshAll()"
            [disabled]="loading() || activityLoading()"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
            aria-label="Refresh statistics"
          >
            <svg lucideRefreshCw [size]="14" [class.animate-spin]="loading() || activityLoading()"></svg>
            <span class="hidden sm:inline">Refresh</span>
          </button>
          <a
            routerLink="/documents"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <svg lucideFiles [size]="15"></svg>
            <span>Browse All</span>
          </a>
          <a
            routerLink="/upload"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <svg lucideUpload [size]="15"></svg>
            <span>Quick Upload</span>
          </a>
        </div>
      </div>

      @if (loading()) {
        <!-- Crisp Loading Skeletons -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          @for (item of [1, 2, 3, 4]; track item) {
            <div class="dms-surface-card rounded-xl p-4.5">
              <div class="flex items-center justify-between">
                <div class="h-3.5 w-24 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                <div class="h-8 w-8 animate-pulse rounded-lg bg-[var(--bg-subtle)]"></div>
              </div>
              <div class="mt-3 h-7 w-16 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
              <div class="mt-3 h-3 w-32 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
            </div>
          }
        </div>
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="dms-surface-card h-72 animate-pulse rounded-xl lg:col-span-7"></div>
          <div class="dms-surface-card h-72 animate-pulse rounded-xl lg:col-span-5"></div>
        </div>
      } @else if (error()) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl border-rose-200 dark:border-rose-800/70 p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">Could not fetch real-time metrics from the server.</p>
          <button
            type="button"
            (click)="loadStats()"
            class="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 text-[13px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="14"></svg>
            Retry
          </button>
        </div>
      } @else if (stats(); as data) {
        <!-- 4 Real-Data KPI Cards -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div class="dms-surface-card rounded-xl p-4.5 transition-colors hover:border-[var(--border-strong)]">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[var(--text-muted)]">Total Documents</span>
              <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <svg lucideFiles [size]="16"></svg>
              </div>
            </div>
            <p class="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {{ data.totalDocuments }}
            </p>
            <div class="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <span class="text-[var(--text-muted)]">Cloud stored assets</span>
              <span class="font-medium tabular-nums text-[var(--text-secondary)]">
                {{ data.recentlyUploadedDocuments.length }} recent
              </span>
            </div>
          </div>

          <div class="dms-surface-card rounded-xl p-4.5 transition-colors hover:border-[var(--border-strong)]">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[var(--text-muted)]">Uploaded This Month</span>
              <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <svg lucideCalendar [size]="16"></svg>
              </div>
            </div>
            <p class="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {{ data.documentsThisMonth }}
            </p>
            <div class="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <span class="text-[var(--text-muted)]">Share of repository</span>
              <span class="font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
                {{ getPercentage(data.documentsThisMonth, data.totalDocuments) }}%
              </span>
            </div>
          </div>

          <div class="dms-surface-card rounded-xl p-4.5 transition-colors hover:border-[var(--border-strong)]">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[var(--text-muted)]">Total Categories</span>
              <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <svg lucideFolder [size]="16"></svg>
              </div>
            </div>
            <p class="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {{ data.totalCategories }}
            </p>
            <div class="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <span class="text-[var(--text-muted)]">In active use</span>
              <span class="font-medium tabular-nums text-[var(--text-secondary)]">
                {{ getActiveCategoryCount(data) }} of {{ data.totalCategories }}
              </span>
            </div>
          </div>

          <div class="dms-surface-card rounded-xl p-4.5 transition-colors hover:border-[var(--border-strong)]">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-[var(--text-muted)]">Total Storage Used</span>
              <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <svg lucideHardDrive [size]="16"></svg>
              </div>
            </div>
            <p class="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {{ formatBytes(data.totalStorageUsed) }}
            </p>
            <div class="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <span class="text-[var(--text-muted)]">Average file size</span>
              <span class="font-medium tabular-nums text-[var(--text-secondary)]">
                {{ formatBytes(getAverageDocSize(data)) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Recent Documents + Category Distribution Chart -->
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <!-- Recent Documents Feed -->
          <div class="dms-surface-card overflow-hidden rounded-xl lg:col-span-7">
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div>
                <h3 class="text-[15px] font-semibold text-[var(--text-primary)]">
                  Recently Uploaded Documents
                </h3>
                <p class="text-xs text-[var(--text-muted)]">
                  Latest files committed to cloud storage
                </p>
              </div>
              <a
                routerLink="/documents"
                class="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                <span>View all</span>
                <svg lucideArrowRight [size]="13"></svg>
              </a>
            </div>

            @if (data.recentlyUploadedDocuments.length === 0) {
              <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                  <svg lucideFileText [size]="20"></svg>
                </div>
                <p class="mt-3 text-sm font-semibold text-[var(--text-primary)]">No documents uploaded yet</p>
                <p class="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                  Upload your first PDF, Word, Excel, or image file to see recent activity here.
                </p>
                <a
                  routerLink="/upload"
                  class="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <svg lucideUpload [size]="13"></svg>
                  Upload Document
                </a>
              </div>
            } @else {
              <div class="divide-y divide-[var(--border-subtle)]">
                @for (doc of data.recentlyUploadedDocuments; track doc._id) {
                  <div class="group flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--bg-hover)] sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex min-w-0 flex-1 items-center gap-3">
                      <app-file-type-icon [fileType]="doc.fileType" size="md" />
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <p class="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
                            {{ doc.name }}
                          </p>
                          <app-file-type-badge [fileType]="doc.fileType" />
                        </div>
                        <div class="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--text-muted)]">
                          <span class="inline-flex items-center rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                            {{ doc.category?.name || 'Uncategorized' }}
                          </span>
                          <span class="inline-flex items-center gap-1">
                            <span class="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-[9px] font-semibold text-[var(--text-secondary)]">
                              {{ getInitials(doc.uploadedBy?.name) }}
                            </span>
                            {{ doc.uploadedBy?.name || 'Unknown' }}
                          </span>
                          <span class="tabular-nums">{{ formatDate(doc.uploadedAt) }}</span>
                          <span class="tabular-nums font-medium text-[var(--text-secondary)]">
                            {{ formatBytes(doc.fileSize) }}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div class="flex shrink-0 items-center justify-end gap-1.5">
                      <button
                        type="button"
                        (click)="openDocument(doc, true)"
                        class="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                      >
                        <svg lucideFileSearch [size]="13"></svg>
                        Preview
                      </button>
                      <button
                        type="button"
                        (click)="openDocument(doc, false)"
                        class="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <svg lucideEye [size]="13"></svg>
                        Details
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Category Distribution Chart & Breakdown -->
          <div class="dms-surface-card flex flex-col rounded-xl p-5 lg:col-span-5">
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div>
                <h3 class="text-[15px] font-semibold text-[var(--text-primary)]">Category Distribution</h3>
                <p class="text-xs text-[var(--text-muted)]">Document share and storage by category</p>
              </div>
              @if (authService.isAdmin()) {
                <a
                  routerLink="/categories"
                  class="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Manage
                </a>
              }
            </div>

            @if (data.categoryDistribution.length === 0) {
              <div class="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <p class="text-sm font-medium text-[var(--text-secondary)]">No categories configured</p>
                <p class="mt-1 text-xs text-[var(--text-muted)]">Categories will populate here once created.</p>
              </div>
            } @else {
              <!-- Detailed Breakdown Rows (clicking filters Documents by category) -->
              <div class="mt-4 space-y-1.5">
                @for (cat of data.categoryDistribution; track cat._id) {
                  <a
                    [routerLink]="['/documents']"
                    [queryParams]="{ category: cat._id }"
                    class="group block rounded-lg px-2.5 py-2 transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <div class="flex items-center justify-between gap-2 text-[13px]">
                      <span class="flex min-w-0 items-center gap-2 font-medium text-[var(--text-primary)] group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"></span>
                        <span class="truncate">{{ cat.name }}</span>
                      </span>
                      <span class="shrink-0 text-xs tabular-nums text-[var(--text-muted)]">
                        <strong class="font-semibold text-[var(--text-secondary)]">{{ cat.count }}</strong>
                        {{ cat.count === 1 ? 'doc' : 'docs' }} · {{ formatBytes(cat.totalSize) }}
                        <span class="ml-1 text-[11px]">({{ getPercentage(cat.count, data.totalDocuments) }}%)</span>
                      </span>
                    </div>
                    <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        class="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
                        [style.width.%]="getPercentage(cat.count, data.totalDocuments)"
                      ></div>
                    </div>
                  </a>
                }
              </div>
            }
          </div>
        </div>
      }

      @if (authService.isAdmin()) {
        <!-- Compact Admin Recent Activity Card -->
        <div class="dms-surface-card overflow-hidden rounded-xl">
          <div class="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
            <div class="flex items-center gap-2">
              <svg lucideActivity [size]="16" class="text-blue-600 dark:text-blue-400"></svg>
              <div>
                <h3 class="text-[15px] font-semibold text-[var(--text-primary)]">Recent Activity</h3>
                <p class="text-xs text-[var(--text-muted)]">
                  Latest workspace audit events
                </p>
              </div>
            </div>
            <a
              routerLink="/activity-logs"
              class="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <span>View all activity</span>
              <svg lucideArrowRight [size]="13"></svg>
            </a>
          </div>

          @if (activityLoading()) {
            <div class="space-y-2 p-4">
              @for (row of [1, 2, 3]; track row) {
                <div class="h-11 animate-pulse rounded-lg bg-[var(--bg-subtle)]"></div>
              }
            </div>
          } @else if (activityError()) {
            <div class="flex items-center justify-between gap-3 px-5 py-4 text-xs">
              <span class="text-rose-700 dark:text-rose-400">{{ activityError() }}</span>
              <button
                type="button"
                (click)="loadRecentActivity()"
                class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Retry
              </button>
            </div>
          } @else if (recentActivity().length === 0) {
            <p class="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
              No recent activity recorded yet.
            </p>
          } @else {
            <div class="divide-y divide-[var(--border-subtle)]">
              @for (item of recentActivity(); track item._id) {
                <button
                  type="button"
                  (click)="selectedActivityLog.set(item)"
                  class="flex w-full flex-col gap-2 px-5 py-3 text-left transition-colors hover:bg-[var(--bg-hover)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div class="flex min-w-0 items-center gap-3">
                    <span
                      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-semibold"
                      [class]="
                        item.actorRole === 'admin'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                      "
                    >
                      {{ getInitials(item.actorName) }}
                    </span>
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2 text-[13px]">
                        <span class="font-semibold text-[var(--text-primary)]">{{ item.actorName }}</span>
                        <span class="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          {{ getAuditActionLabel(item.action) }}
                        </span>
                        @if (item.entityName) {
                          <span class="truncate text-xs text-[var(--text-muted)]">
                            {{ item.entityName }}
                          </span>
                        }
                      </div>
                      <p class="mt-0.5 truncate text-xs text-[var(--text-muted)]">{{ item.description }}</p>
                    </div>
                  </div>

                  <div class="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span class="text-xs tabular-nums text-[var(--text-muted)]">
                      {{ formatDateTime(item.createdAt) }}
                    </span>
                    <span
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                      [class]="
                        item.status === 'success'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      "
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [class]="item.status === 'success' ? 'bg-emerald-500' : 'bg-rose-500'"
                      ></span>
                      {{ item.status === 'success' ? 'Success' : 'Failed' }}
                    </span>
                  </div>
                </button>
              }
            </div>
          }
        </div>
      }
    </div>

    <app-document-details-modal
      [document]="selectedDocument()"
      [startExpanded]="expandPreviewModal()"
      [canDelete]="selectedDocument() ? canDelete(selectedDocument()!) : false"
      (deleteRequested)="selectedDocument.set(null); promptDelete($event)"
      (closed)="selectedDocument.set(null)"
    />

    <app-activity-log-details-modal
      [log]="selectedActivityLog()"
      (closed)="selectedActivityLog.set(null)"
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
export class DashboardPageComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly documentService = inject(DocumentService);
  private readonly auditLogService = inject(AuditLogService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly stats = signal<DashboardStats | null>(null);
  readonly recentActivity = signal<AuditLogItem[]>([]);
  readonly activityLoading = signal(false);
  readonly activityError = signal<string | null>(null);
  readonly selectedActivityLog = signal<AuditLogItem | null>(null);
  readonly selectedDocument = signal<DocumentItem | null>(null);
  readonly expandPreviewModal = signal(false);
  readonly docToDelete = signal<DocumentItem | null>(null);
  readonly deleting = signal(false);

  readonly formatBytes = formatBytes;
  readonly formatDate = formatDate;
  readonly formatDateTime = formatDateTime;
  readonly getInitials = getInitials;
  readonly getAuditActionLabel = getAuditActionLabel;

  canDelete(doc: DocumentItem): boolean {
    if (this.authService.isAdmin()) return true;
    const currentUserId = this.authService.currentUser()?._id;
    return !!currentUserId && doc.uploadedBy?._id === currentUserId;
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
        this.loadStats();
      },
      error: (err) => {
        this.deleting.set(false);
        this.toast.error(extractApiErrorMessage(err, 'Failed to delete document.'));
      },
    });
  }

  openDocument(doc: DocumentItem, expandPreview = false): void {
    this.expandPreviewModal.set(expandPreview);
    this.selectedDocument.set(doc);
  }

  ngOnInit(): void {
    this.loadStats();
    if (this.authService.isAdmin()) {
      this.loadRecentActivity();
    }
  }

  refreshAll(): void {
    this.loadStats();
    if (this.authService.isAdmin()) {
      this.loadRecentActivity();
    }
  }

  loadRecentActivity(): void {
    this.activityLoading.set(true);
    this.activityError.set(null);
    this.auditLogService.getAuditLogs({ page: 1, limit: 5, order: 'desc' }).subscribe({
      next: (res) => {
        this.recentActivity.set(res.data);
        this.activityLoading.set(false);
      },
      error: (err) => {
        this.activityLoading.set(false);
        this.activityError.set(extractApiErrorMessage(err, 'Failed to load recent activity.'));
      },
    });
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

  getAverageDocSize(data: DashboardStats): number {
    if (!data.totalDocuments || data.totalDocuments <= 0) return 0;
    return Math.round(data.totalStorageUsed / data.totalDocuments);
  }

  getActiveCategoryCount(data: DashboardStats): number {
    return data.categoryDistribution.filter((c) => c.count > 0).length;
  }
}
