import { Component, inject } from '@angular/core';
import {
  LucideCircleCheck,
  LucideCircleExclamationPoint,
  LucideInfo,
  LucideX,
} from '@lucide/angular';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [LucideCircleCheck, LucideCircleExclamationPoint, LucideInfo, LucideX],
  template: `
    <div
      class="fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="dms-toast-panel pointer-events-auto flex items-start gap-3 rounded-xl border bg-[var(--bg-surface-elevated)] p-3.5 transition-all"
          [class]="
            toast.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-800/70'
              : toast.type === 'error'
                ? 'border-rose-200 dark:border-rose-800/70'
                : 'border-blue-200 dark:border-blue-800/70'
          "
        >
          <div class="mt-0.5 shrink-0">
            @if (toast.type === 'success') {
              <svg lucideCircleCheck [size]="17" class="text-emerald-600 dark:text-emerald-400"></svg>
            } @else if (toast.type === 'error') {
              <svg lucideCircleExclamationPoint [size]="17" class="text-rose-600 dark:text-rose-400"></svg>
            } @else {
              <svg lucideInfo [size]="17" class="text-blue-600 dark:text-blue-400"></svg>
            }
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[13px] font-semibold text-[var(--text-primary)]">{{ toast.title }}</p>
            <p class="mt-0.5 text-[13px] leading-snug text-[var(--text-secondary)] break-words">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            aria-label="Dismiss notification"
          >
            <svg lucideX [size]="15"></svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
