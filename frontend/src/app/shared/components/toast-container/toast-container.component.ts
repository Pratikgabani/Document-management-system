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
          class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg transition-all"
          [class.border-emerald-200]="toast.type === 'success'"
          [class.border-rose-200]="toast.type === 'error'"
          [class.border-blue-200]="toast.type === 'info'"
        >
          <div class="mt-0.5 shrink-0">
            @if (toast.type === 'success') {
              <svg lucideCircleCheck [size]="18" class="text-emerald-600"></svg>
            } @else if (toast.type === 'error') {
              <svg lucideCircleExclamationPoint [size]="18" class="text-rose-600"></svg>
            } @else {
              <svg lucideInfo [size]="18" class="text-blue-600"></svg>
            }
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-slate-900">{{ toast.title }}</p>
            <p class="mt-0.5 text-sm text-slate-600 break-words">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            <svg lucideX [size]="16"></svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
