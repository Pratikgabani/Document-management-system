import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LucideFileText } from '@lucide/angular';
import { ParsedDocxDocument } from '../../utils/office-preview.utils';

@Component({
  selector: 'app-docx-preview',
  standalone: true,
  imports: [LucideFileText],
  template: `
    @if (documentData(); as doc) {
      @if (doc.isEmpty) {
        <div class="flex w-full flex-col items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-12 text-center">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideFileText [size]="20"></svg>
          </div>
          <p class="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            No readable content found
          </p>
          <p class="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
            This DOCX file appears to be blank or contains elements that could not be extracted for inline preview.
          </p>
        </div>
      } @else {
        <div
          class="w-full overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 sm:p-5"
          [class.max-h-[60vh]]="expanded()"
          [class.max-h-[450px]]="!expanded()"
        >
          <article
            class="dms-docx-content mx-auto w-full max-w-[760px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-6 shadow-xs sm:px-9 sm:py-8"
            [style.fontSize.px]="scaledFontSize()"
            [innerHTML]="trustedSanitizedHtml()"
          ></article>
        </div>
      }
    }
  `,
})
export class DocxPreviewComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly documentData = input.required<ParsedDocxDocument>();
  readonly zoom = input<number>(100);
  readonly expanded = input<boolean>(false);

  readonly scaledFontSize = computed(() => Math.round((14 * this.zoom()) / 100 * 10) / 10);

  /**
   * documentData().sanitizedHtml is sanitized through DOMPurify before binding.
   */
  readonly trustedSanitizedHtml = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(this.documentData().sanitizedHtml)
  );
}
