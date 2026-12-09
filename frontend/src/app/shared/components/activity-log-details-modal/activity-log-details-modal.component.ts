import { Component, HostListener, computed, input, output } from '@angular/core';
import {
  LucideActivity,
  LucideCalendar,
  LucideGlobe,
  LucideLayers,
  LucideMonitor,
  LucideShieldCheck,
  LucideUser,
  LucideX,
} from '@lucide/angular';
import {
  AuditLogItem,
  getAuditActionLabel,
  getAuditEntityLabel,
} from '../../../core/models/audit-log.model';
import { formatBytes, formatDateTime, getInitials } from '../../utils/formatters';

const SENSITIVE_META_FRAGMENTS = [
  'password',
  'token',
  'secret',
  'cookie',
  'authorization',
  'credential',
  'apikey',
  'api_key',
  'privateurl',
  'private_url',
  'secureurl',
  'secure_url',
  'signedurl',
  'signed_url',
  'cloudinary',
];

@Component({
  selector: 'app-activity-log-details-modal',
  standalone: true,
  imports: [
    LucideX,
    LucideActivity,
    LucideCalendar,
    LucideLayers,
    LucideUser,
    LucideShieldCheck,
    LucideGlobe,
    LucideMonitor,
  ],
  template: `
    @if (log(); as item) {
      <div
        class="dms-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-[2px] dark:bg-black/75"
        role="dialog"
        aria-modal="true"
        aria-label="Activity details"
        (click)="onBackdropClick($event)"
      >
        <div class="dms-modal-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                [class]="
                  item.status === 'success'
                    ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400'
                    : 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-400'
                "
              >
                <svg lucideActivity [size]="17"></svg>
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="truncate text-base font-semibold tracking-tight text-[var(--text-primary)]">
                    {{ getAuditActionLabel(item.action) }}
                  </h2>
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
                </div>
                <p class="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {{ item.action }} · {{ getAuditEntityLabel(item.entityType) }}
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              aria-label="Close activity details"
            >
              <svg lucideX [size]="17"></svg>
            </button>
          </div>

          <!-- Body -->
          <div class="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
            <!-- Description Summary -->
            <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Summary Description
              </p>
              <p class="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                {{ item.description }}
              </p>
            </div>

            <!-- Actor & Resource Grid -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <!-- Actor Card -->
              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Actor Information
                </h3>

                <div class="flex items-center gap-3">
                  <div
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold"
                    [class]="
                      item.actorRole === 'admin'
                        ? 'bg-blue-600 text-white'
                        : item.actorRole === 'user'
                          ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    "
                  >
                    {{ getInitials(item.actorName) }}
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <p class="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {{ item.actorName || 'Anonymous' }}
                      </p>
                      <span
                        class="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                        [class]="
                          item.actorRole === 'admin'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        "
                      >
                        @if (item.actorRole === 'admin') {
                          <svg lucideShieldCheck [size]="10"></svg>
                        } @else {
                          <svg lucideUser [size]="10"></svg>
                        }
                        {{ item.actorRole }}
                      </span>
                    </div>
                    <p class="truncate text-xs text-[var(--text-muted)]">
                      {{ item.actorEmail || 'No email captured' }}
                    </p>
                  </div>
                </div>

                <div class="border-t border-[var(--border-subtle)] pt-2.5 text-xs space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[var(--text-muted)]">Account Link</span>
                    <span class="font-mono text-[11px] text-[var(--text-secondary)]">
                      {{ resolveUserId(item) || 'Unauthenticated / None' }}
                    </span>
                  </div>
                  @if (item.ipAddress) {
                    <div class="flex items-center justify-between gap-2">
                      <span class="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <svg lucideGlobe [size]="12"></svg>
                        IP Address
                      </span>
                      <span class="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                        {{ item.ipAddress }}
                      </span>
                    </div>
                  }
                </div>
              </div>

              <!-- Resource & Timestamp Card -->
              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                <h3 class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Resource & Context
                </h3>

                <div class="space-y-2.5 text-xs">
                  <div class="flex items-start gap-2">
                    <svg lucideLayers [size]="14" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                    <div class="min-w-0">
                      <p class="text-[11px] text-[var(--text-muted)]">
                        Affected {{ getAuditEntityLabel(item.entityType) }}
                      </p>
                      <p class="break-words text-[13px] font-medium text-[var(--text-primary)]">
                        {{ item.entityName || 'N/A' }}
                      </p>
                      @if (item.entityId) {
                        <p class="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                          ID: {{ item.entityId }}
                        </p>
                      }
                    </div>
                  </div>

                  <div class="flex items-start gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                    <svg lucideCalendar [size]="14" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                    <div>
                      <p class="text-[11px] text-[var(--text-muted)]">Timestamp</p>
                      <p class="text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                        {{ formatDateTime(item.createdAt) }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Safe Metadata Panel -->
            <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <h3 class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Safe Metadata
              </h3>

              @if (safeMetadataEntries().length === 0) {
                <p class="mt-2 text-xs text-[var(--text-muted)]">
                  No additional metadata recorded for this event.
                </p>
              } @else {
                <div class="mt-3 divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                  @for (entry of safeMetadataEntries(); track entry.key) {
                    <div class="flex flex-col gap-1 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between">
                      <span class="font-medium text-[var(--text-muted)]">{{ entry.label }}</span>
                      <span class="break-all font-mono text-[12px] text-[var(--text-primary)]">
                        {{ entry.value }}
                      </span>
                    </div>
                  }
                </div>
              }

              @if (item.userAgent) {
                <div class="mt-3 flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-xs">
                  <svg lucideMonitor [size]="13" class="mt-0.5 shrink-0 text-[var(--text-muted)]"></svg>
                  <span class="break-all text-[11px] text-[var(--text-muted)]">{{ item.userAgent }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Footer -->
          <div class="flex justify-end border-t border-[var(--border-subtle)] px-5 py-3 sm:px-6">
            <button
              type="button"
              (click)="closed.emit()"
              class="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ActivityLogDetailsModalComponent {
  readonly log = input<AuditLogItem | null>(null);
  readonly closed = output<void>();

  readonly formatDateTime = formatDateTime;
  readonly getInitials = getInitials;
  readonly getAuditActionLabel = getAuditActionLabel;
  readonly getAuditEntityLabel = getAuditEntityLabel;

  readonly safeMetadataEntries = computed(() => {
    const item = this.log();
    if (!item || !item.metadata || typeof item.metadata !== 'object') {
      return [];
    }

    return Object.entries(item.metadata)
      .filter(([key, value]) => {
        const lower = key.toLowerCase();
        if (SENSITIVE_META_FRAGMENTS.some((fragment) => lower.includes(fragment))) {
          return false;
        }
        return value !== undefined && value !== null && value !== '';
      })
      .map(([key, value]) => ({
        key,
        label: this.formatKeyLabel(key),
        value: this.formatMetaValue(key, value),
      }));
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.log()) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  resolveUserId(item: AuditLogItem): string | null {
    if (!item.user) return null;
    if (typeof item.user === 'string') return item.user;
    return item.user._id || null;
  }

  private formatKeyLabel(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/[_-]+/g, ' ')
      .replace(/^./, (c) => c.toUpperCase())
      .trim();
  }

  private formatMetaValue(key: string, value: unknown): string {
    if (key.toLowerCase() === 'filesize' && typeof value === 'number') {
      return `${formatBytes(value)} (${value} bytes)`;
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  }
}
