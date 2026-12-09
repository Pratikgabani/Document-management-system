import { Component, input, output } from '@angular/core';
import { LucideTriangleExclamationPoint, LucideX } from '@lucide/angular';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [LucideTriangleExclamationPoint, LucideX],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
      >
        <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-start gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                [class.bg-rose-50]="variant() === 'danger'"
                [class.text-rose-600]="variant() === 'danger'"
                [class.bg-blue-50]="variant() !== 'danger'"
                [class.text-blue-600]="variant() !== 'danger'"
              >
                <svg lucideTriangleExclamationPoint [size]="20"></svg>
              </div>
              <div>
                <h3 class="text-base font-semibold text-slate-900">{{ title() }}</h3>
                <p class="mt-1.5 text-sm leading-relaxed text-slate-600">{{ message() }}</p>
              </div>
            </div>
            <button
              type="button"
              [disabled]="busy()"
              (click)="cancelled.emit()"
              class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              aria-label="Close dialog"
            >
              <svg lucideX [size]="18"></svg>
            </button>
          </div>

          <div class="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              [disabled]="busy()"
              (click)="cancelled.emit()"
              class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              [disabled]="busy()"
              (click)="confirmed.emit()"
              class="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors disabled:opacity-60"
              [class.bg-rose-600]="variant() === 'danger'"
              [class.hover:bg-rose-700]="variant() === 'danger'"
              [class.bg-blue-600]="variant() !== 'danger'"
              [class.hover:bg-blue-700]="variant() !== 'danger'"
            >
              @if (busy()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
              }
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('Confirm Action');
  readonly message = input<string>('Are you sure you want to continue?');
  readonly confirmLabel = input<string>('Confirm');
  readonly cancelLabel = input<string>('Cancel');
  readonly variant = input<'danger' | 'primary'>('danger');
  readonly busy = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
