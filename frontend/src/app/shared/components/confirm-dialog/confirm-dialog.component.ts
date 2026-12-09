import { Component, HostListener, input, output } from '@angular/core';
import { LucideTriangleExclamationPoint, LucideX } from '@lucide/angular';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [LucideTriangleExclamationPoint, LucideX],
  template: `
    @if (open()) {
      <div
        class="dms-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        (click)="onBackdropClick($event)"
      >
        <div class="dms-modal-panel w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-start gap-3">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                [class]="
                  variant() === 'danger'
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                    : 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                "
              >
                <svg lucideTriangleExclamationPoint [size]="18"></svg>
              </div>
              <div>
                <h3 class="text-[15px] font-semibold text-[var(--text-primary)]">{{ title() }}</h3>
                <p class="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{{ message() }}</p>
              </div>
            </div>
            <button
              type="button"
              [disabled]="busy()"
              (click)="cancelled.emit()"
              class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              aria-label="Close dialog"
            >
              <svg lucideX [size]="17"></svg>
            </button>
          </div>

          <div class="mt-5 flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              [disabled]="busy()"
              (click)="cancelled.emit()"
              class="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-50"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              [disabled]="busy()"
              (click)="confirmed.emit()"
              class="inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors disabled:opacity-60"
              [class.bg-rose-600]="variant() === 'danger'"
              [class.hover:bg-rose-700]="variant() === 'danger'"
              [class.bg-blue-600]="variant() !== 'danger'"
              [class.hover:bg-blue-700]="variant() !== 'danger'"
            >
              @if (busy()) {
                <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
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

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open() && !this.busy()) {
      this.cancelled.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.busy()) {
      this.cancelled.emit();
    }
  }
}
