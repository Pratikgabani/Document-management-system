import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideFileText, LucideLayoutDashboard } from '@lucide/angular';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, LucideFileText, LucideLayoutDashboard],
  template: `
    <div class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
      <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <svg lucideFileText [size]="28"></svg>
      </div>
      <p class="mt-4 text-xs font-semibold uppercase tracking-wider text-blue-600">404 Error</p>
      <h2 class="mt-1 text-xl font-bold text-slate-900">Page not found</h2>
      <p class="mt-1.5 max-w-sm text-sm text-slate-500">
        The page you requested does not exist or has been moved.
      </p>
      <a
        routerLink="/dashboard"
        class="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        <svg lucideLayoutDashboard [size]="16"></svg>
        Back to Dashboard
      </a>
    </div>
  `,
})
export class NotFoundPageComponent {}
