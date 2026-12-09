import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideActivity,
  LucideChevronLeft,
  LucideChevronRight,
  LucideEye,
  LucideRefreshCw,
  LucideSearch,
  LucideSlidersHorizontal,
  LucideX,
} from '@lucide/angular';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { PaginationMeta } from '../../core/models/api.model';
import {
  AUDIT_ACTION_OPTIONS,
  AUDIT_ENTITY_OPTIONS,
  AuditAction,
  AuditEntityType,
  AuditLogItem,
  AuditStatus,
  getAuditActionLabel,
  getAuditEntityLabel,
} from '../../core/models/audit-log.model';
import { AuditLogService } from '../../core/services/audit-log.service';
import { ActivityLogDetailsModalComponent } from '../../shared/components/activity-log-details-modal/activity-log-details-modal.component';
import {
  extractApiErrorMessage,
  formatDateTime,
  getInitials,
} from '../../shared/utils/formatters';

@Component({
  selector: 'app-activity-logs-page',
  standalone: true,
  imports: [
    FormsModule,
    ActivityLogDetailsModalComponent,
    LucideActivity,
    LucideSearch,
    LucideRefreshCw,
    LucideEye,
    LucideChevronLeft,
    LucideChevronRight,
    LucideSlidersHorizontal,
    LucideX,
  ],
  template: `
    <div class="dms-page-enter space-y-5">
      <!-- Page Header -->
      <div class="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Activity Logs
            </h2>
            @if (pagination(); as pageMeta) {
              <span class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                {{ pageMeta.totalRecords }} {{ pageMeta.totalRecords === 1 ? 'event' : 'events' }}
              </span>
            }
          </div>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Monitor and review actions performed across your document workspace.
          </p>
        </div>

        <button
          type="button"
          (click)="loadLogs()"
          [disabled]="loading()"
          class="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50 sm:self-auto"
          aria-label="Refresh activity logs"
        >
          <svg lucideRefreshCw [size]="14" [class.animate-spin]="loading()"></svg>
          <span>Refresh</span>
        </button>
      </div>

      <!-- Server-Side Filter & Search Toolbar -->
      <div class="dms-surface-card rounded-xl p-3.5 space-y-2.5">
        <div class="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <!-- Search by Actor Name / Email -->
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
              placeholder="Search user name or email..."
              aria-label="Search activity logs by user name or email"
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

          <!-- Action Filter -->
          <div class="md:col-span-3">
            <select
              [ngModel]="selectedAction()"
              (ngModelChange)="onActionChange($event)"
              aria-label="Filter by action"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Actions</option>
              @for (opt of actionOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <!-- Entity Type Filter -->
          <div class="md:col-span-2">
            <select
              [ngModel]="selectedEntityType()"
              (ngModelChange)="onEntityTypeChange($event)"
              aria-label="Filter by entity type"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Entities</option>
              @for (opt of entityOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <!-- Status Filter -->
          <div class="md:col-span-2">
            <select
              [ngModel]="selectedStatus()"
              (ngModelChange)="onStatusChange($event)"
              aria-label="Filter by status"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Statuses</option>
              <option value="success">Success Only</option>
              <option value="failed">Failed Only</option>
            </select>
          </div>

          <!-- Page Size -->
          <div class="md:col-span-1">
            <select
              [ngModel]="pageSize()"
              (ngModelChange)="onPageSizeChange($event)"
              aria-label="Logs per page"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-[13px] tabular-nums text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option [ngValue]="10">10</option>
              <option [ngValue]="20">20</option>
              <option [ngValue]="50">50</option>
              <option [ngValue]="100">100</option>
            </select>
          </div>
        </div>

        <!-- Date Range Row -->
        <div class="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-2.5">
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="font-medium text-[var(--text-muted)]">Date Range:</span>
            <label class="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
              <span>From</span>
              <input
                type="date"
                [ngModel]="startDate()"
                (ngModelChange)="onStartDateChange($event)"
                aria-label="Start date"
                class="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs tabular-nums text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
            <label class="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
              <span>To</span>
              <input
                type="date"
                [ngModel]="endDate()"
                (ngModelChange)="onEndDateChange($event)"
                aria-label="End date"
                class="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs tabular-nums text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
          </div>

          @if (hasActiveFilters()) {
            <button
              type="button"
              (click)="resetFilters()"
              class="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <svg lucideSlidersHorizontal [size]="12"></svg>
              <span>Clear filters</span>
            </button>
          }
        </div>
      </div>

      <!-- Content Area -->
      @if (loading()) {
        <div class="dms-surface-card space-y-2.5 rounded-xl p-4">
          @for (row of [1, 2, 3, 4, 5, 6]; track row) {
            <div class="flex items-center gap-4 rounded-lg border border-[var(--border-subtle)] p-3">
              <div class="h-8 w-8 animate-pulse rounded-lg bg-[var(--bg-subtle)]"></div>
              <div class="flex-1 space-y-1.5">
                <div class="h-3.5 w-44 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                <div class="h-3 w-64 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
              </div>
              <div class="hidden h-5 w-24 animate-pulse rounded bg-[var(--bg-subtle)] sm:block"></div>
              <div class="hidden h-5 w-16 animate-pulse rounded-full bg-[var(--bg-subtle)] md:block"></div>
            </div>
          }
        </div>
      } @else if (error()) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl border-rose-200 dark:border-rose-800/70 p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">
            Adjust filter parameters or retry fetching activity records.
          </p>
          <button
            type="button"
            (click)="loadLogs()"
            class="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 text-[13px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="14"></svg>
            Retry
          </button>
        </div>
      } @else if (logs().length === 0) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideActivity [size]="22"></svg>
          </div>
          <h3 class="mt-4 text-[15px] font-semibold text-[var(--text-primary)]">
            {{ hasActiveFilters() ? 'No matching activity records found' : 'No activity logs recorded yet' }}
          </h3>
          <p class="mt-1 max-w-sm text-[13px] text-[var(--text-muted)]">
            {{
              hasActiveFilters()
                ? 'Try clearing your filters or expanding the selected date range.'
                : 'Workspace authentication, document, category, and user events will appear here.'
            }}
          </p>
          @if (hasActiveFilters()) {
            <button
              type="button"
              (click)="resetFilters()"
              class="mt-4 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              Clear Filters
            </button>
          }
        </div>
      } @else {
        <!-- Desktop Activity Table -->
        <div class="dms-surface-card hidden overflow-hidden rounded-xl md:block">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-[13px]">
              <thead class="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th class="px-4 py-3">User</th>
                  <th class="px-3.5 py-3">Action</th>
                  <th class="px-3.5 py-3">Resource</th>
                  <th class="px-3.5 py-3">Description</th>
                  <th class="px-3.5 py-3">Date &amp; Time</th>
                  <th class="px-3.5 py-3">Status</th>
                  <th class="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                @for (item of logs(); track item._id) {
                  <tr
                    class="cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                    (click)="selectedLog.set(item)"
                  >
                    <td class="max-w-[200px] px-4 py-3">
                      <div class="flex items-center gap-2.5">
                        <span
                          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold"
                          [class]="
                            item.actorRole === 'admin'
                              ? 'bg-blue-600 text-white'
                              : item.actorRole === 'user'
                                ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          "
                        >
                          {{ getInitials(item.actorName) }}
                        </span>
                        <div class="min-w-0">
                          <p class="truncate font-semibold text-[var(--text-primary)]">
                            {{ item.actorName || 'Anonymous' }}
                          </p>
                          <p class="truncate text-[11px] text-[var(--text-muted)]">
                            {{ item.actorEmail || item.actorRole }}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-3">
                      <span
                        class="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium"
                        [class]="getActionBadgeClass(item)"
                      >
                        {{ getAuditActionLabel(item.action) }}
                      </span>
                    </td>
                    <td class="max-w-[175px] px-3.5 py-3">
                      <p class="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                        {{ getAuditEntityLabel(item.entityType) }}
                      </p>
                      <p class="truncate text-xs font-medium text-[var(--text-primary)]">
                        {{ item.entityName || '—' }}
                      </p>
                    </td>
                    <td class="max-w-[270px] px-3.5 py-3">
                      <p class="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {{ item.description }}
                      </p>
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-3 text-xs tabular-nums text-[var(--text-secondary)]">
                      {{ formatDateTime(item.createdAt) }}
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-3">
                      <span
                        class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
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
                    </td>
                    <td class="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        (click)="$event.stopPropagation(); selectedLog.set(item)"
                        class="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        aria-label="Inspect activity details"
                      >
                        <svg lucideEye [size]="13"></svg>
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Mobile Activity Cards -->
        <div class="space-y-3 md:hidden">
          @for (item of logs(); track item._id) {
            <div
              class="dms-surface-card space-y-3 rounded-xl p-4"
              (click)="selectedLog.set(item)"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2.5">
                  <span
                    class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold"
                    [class]="
                      item.actorRole === 'admin'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    "
                  >
                    {{ getInitials(item.actorName) }}
                  </span>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {{ item.actorName || 'Anonymous' }}
                    </p>
                    <p class="truncate text-xs text-[var(--text-muted)]">
                      {{ item.actorEmail || item.actorRole }}
                    </p>
                  </div>
                </div>
                <span
                  class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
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

              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span
                  class="inline-flex items-center rounded-md border px-2 py-0.5 font-medium"
                  [class]="getActionBadgeClass(item)"
                >
                  {{ getAuditActionLabel(item.action) }}
                </span>
                @if (item.entityName) {
                  <span class="truncate text-[var(--text-muted)]">
                    {{ getAuditEntityLabel(item.entityType) }}:
                    <strong class="font-medium text-[var(--text-primary)]">{{ item.entityName }}</strong>
                  </span>
                }
              </div>

              <p class="text-xs leading-relaxed text-[var(--text-secondary)]">
                {{ item.description }}
              </p>

              <div class="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <span class="tabular-nums text-[var(--text-muted)]">{{ formatDateTime(item.createdAt) }}</span>
                <button
                  type="button"
                  (click)="$event.stopPropagation(); selectedLog.set(item)"
                  class="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                >
                  <svg lucideEye [size]="12"></svg>
                  Inspect
                </button>
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (pagination(); as pageMeta) {
          <div class="dms-surface-card flex flex-col items-center justify-between gap-3 rounded-xl px-4 py-3 sm:flex-row">
            <p class="text-xs tabular-nums text-[var(--text-muted)]">
              Showing page <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.currentPage }}</span>
              of <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.totalPages }}</span>
              ({{ pageMeta.totalRecords }} total {{ pageMeta.totalRecords === 1 ? 'record' : 'records' }})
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

    <app-activity-log-details-modal
      [log]="selectedLog()"
      (closed)="selectedLog.set(null)"
    />
  `,
})
export class ActivityLogsPageComponent implements OnInit, OnDestroy {
  private readonly auditLogService = inject(AuditLogService);

  private readonly searchInput$ = new Subject<string>();
  private searchSub?: Subscription;

  readonly logs = signal<AuditLogItem[]>([]);
  readonly pagination = signal<PaginationMeta | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly selectedLog = signal<AuditLogItem | null>(null);

  readonly searchTerm = signal('');
  readonly selectedAction = signal<AuditAction | ''>('');
  readonly selectedEntityType = signal<AuditEntityType | ''>('');
  readonly selectedStatus = signal<AuditStatus | ''>('');
  readonly startDate = signal('');
  readonly endDate = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(20);

  readonly actionOptions = AUDIT_ACTION_OPTIONS;
  readonly entityOptions = AUDIT_ENTITY_OPTIONS;

  readonly formatDateTime = formatDateTime;
  readonly getInitials = getInitials;
  readonly getAuditActionLabel = getAuditActionLabel;
  readonly getAuditEntityLabel = getAuditEntityLabel;

  ngOnInit(): void {
    this.searchSub = this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.currentPage.set(1);
        this.loadLogs();
      });

    this.loadLogs();
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }

  hasActiveFilters(): boolean {
    return (
      !!this.searchTerm().trim() ||
      !!this.selectedAction() ||
      !!this.selectedEntityType() ||
      !!this.selectedStatus() ||
      !!this.startDate() ||
      !!this.endDate()
    );
  }

  onSearchChange(value: string): void {
    this.searchInput$.next(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.currentPage.set(1);
    this.loadLogs();
  }

  onActionChange(value: AuditAction | ''): void {
    this.selectedAction.set(value);
    this.currentPage.set(1);
    this.loadLogs();
  }

  onEntityTypeChange(value: AuditEntityType | ''): void {
    this.selectedEntityType.set(value);
    this.currentPage.set(1);
    this.loadLogs();
  }

  onStatusChange(value: AuditStatus | ''): void {
    this.selectedStatus.set(value);
    this.currentPage.set(1);
    this.loadLogs();
  }

  onStartDateChange(value: string): void {
    this.startDate.set(value);
    this.currentPage.set(1);
    this.loadLogs();
  }

  onEndDateChange(value: string): void {
    this.endDate.set(value);
    this.currentPage.set(1);
    this.loadLogs();
  }

  onPageSizeChange(value: number): void {
    this.pageSize.set(Math.min(100, Math.max(1, Number(value) || 20)));
    this.currentPage.set(1);
    this.loadLogs();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadLogs();
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.selectedAction.set('');
    this.selectedEntityType.set('');
    this.selectedStatus.set('');
    this.startDate.set('');
    this.endDate.set('');
    this.currentPage.set(1);
    this.loadLogs();
  }

  loadLogs(): void {
    if (this.startDate() && this.endDate() && this.startDate() > this.endDate()) {
      this.loading.set(false);
      this.error.set('Start date cannot be later than end date.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.auditLogService
      .getAuditLogs({
        search: this.searchTerm(),
        action: this.selectedAction(),
        entityType: this.selectedEntityType(),
        status: this.selectedStatus(),
        startDate: this.startDate(),
        endDate: this.endDate(),
        order: 'desc',
        page: this.currentPage(),
        limit: this.pageSize(),
      })
      .subscribe({
        next: (res) => {
          this.logs.set(res.data);
          this.pagination.set(res.pagination);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(extractApiErrorMessage(err, 'Failed to load activity logs.'));
        },
      });
  }

  getActionBadgeClass(item: AuditLogItem): string {
    if (item.status === 'failed' || item.action === 'SUSPICIOUS_AUTH') {
      return 'border-rose-200 bg-rose-50/80 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300';
    }
    if (item.action.endsWith('_DELETE') || item.action === 'USER_DEACTIVATE') {
      return 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300';
    }
    if (item.entityType === 'document' || item.action === 'LOGIN_SUCCESS') {
      return 'border-blue-200 bg-blue-50/70 text-blue-700 dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-blue-300';
    }
    return 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]';
  }
}
