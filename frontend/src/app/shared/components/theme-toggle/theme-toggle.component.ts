import { Component, inject, input } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [LucideSun, LucideMoon],
  template: `
    @if (variant() === 'segmented') {
      <div
        role="group"
        aria-label="Color theme"
        class="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
      >
        <button
          type="button"
          (click)="themeService.setTheme('light')"
          [attr.aria-pressed]="!themeService.isDark()"
          aria-label="Light mode"
          class="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          [class]="
            !themeService.isDark()
              ? 'bg-[var(--bg-surface)] text-slate-900 shadow-xs ring-1 ring-slate-200/80'
              : 'text-slate-400 hover:text-slate-200'
          "
        >
          <svg
            lucideSun
            [size]="14"
            [class]="!themeService.isDark() ? 'text-amber-500' : 'text-current'"
          ></svg>
          <span>Light</span>
        </button>

        <button
          type="button"
          (click)="themeService.setTheme('dark')"
          [attr.aria-pressed]="themeService.isDark()"
          aria-label="Dark mode"
          class="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          [class]="
            themeService.isDark()
              ? 'bg-[var(--bg-surface-elevated)] text-slate-100 shadow-xs ring-1 ring-slate-700'
              : 'text-slate-500 hover:text-slate-800'
          "
        >
          <svg
            lucideMoon
            [size]="14"
            [class]="themeService.isDark() ? 'text-blue-400' : 'text-current'"
          ></svg>
          <span>Dark</span>
        </button>
      </div>
    } @else {
      <div
        role="group"
        aria-label="Color theme"
        class="inline-flex items-center gap-0.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-xs"
      >
        <button
          type="button"
          (click)="themeService.setTheme('light')"
          [attr.aria-pressed]="!themeService.isDark()"
          aria-label="Switch to Light mode"
          title="Light mode"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          [class]="
            !themeService.isDark()
              ? 'bg-slate-100 text-amber-500 shadow-xs'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          "
        >
          <svg lucideSun [size]="15"></svg>
          <span class="sr-only">Light mode</span>
        </button>

        <button
          type="button"
          (click)="themeService.setTheme('dark')"
          [attr.aria-pressed]="themeService.isDark()"
          aria-label="Switch to Dark mode"
          title="Dark mode"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          [class]="
            themeService.isDark()
              ? 'bg-slate-800 text-blue-400 shadow-xs ring-1 ring-slate-700'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          "
        >
          <svg lucideMoon [size]="15"></svg>
          <span class="sr-only">Dark mode</span>
        </button>
      </div>
    }
  `,
})
export class ThemeToggleComponent {
  readonly themeService = inject(ThemeService);
  readonly variant = input<'segmented' | 'compact'>('segmented');
}
