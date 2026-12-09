import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideFiles, LucideFileText, LucideLayoutDashboard } from '@lucide/angular';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, LucideFileText, LucideLayoutDashboard, LucideFiles],
  template: `
    <div class="dms-page-enter dms-surface-card flex flex-col items-center justify-center rounded-xl px-6 py-16 text-center">
      <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
        <svg lucideFileText [size]="24"></svg>
      </div>
      <p class="mt-4 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
        404 Error
      </p>
      <h2 class="mt-1 text-xl font-semibold tracking-tight text-[var(--text-primary)]">Page not found</h2>
      <p class="mt-1.5 max-w-sm text-[13px] text-[var(--text-muted)]">
        The workspace route you requested does not exist or has been moved.
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <a
          routerLink="/documents"
          class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <svg lucideFiles [size]="15"></svg>
          Browse Documents
        </a>
        <a
          routerLink="/dashboard"
          class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700"
        >
          <svg lucideLayoutDashboard [size]="15"></svg>
          Back to Dashboard
        </a>
      </div>
    </div>
  `,
})
export class NotFoundPageComponent {}
