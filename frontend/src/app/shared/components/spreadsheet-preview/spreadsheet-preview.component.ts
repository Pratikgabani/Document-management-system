import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import {
  LucideAlertTriangle,
  LucideChevronLeft,
  LucideChevronRight,
  LucideDownload,
  LucideFileSpreadsheet,
} from '@lucide/angular';
import { ParsedWorkbook, ParsedWorksheet } from '../../utils/office-preview.utils';

const ROWS_PER_PAGE = 100;

@Component({
  selector: 'app-spreadsheet-preview',
  standalone: true,
  imports: [
    LucideFileSpreadsheet,
    LucideAlertTriangle,
    LucideChevronLeft,
    LucideChevronRight,
    LucideDownload,
  ],
  template: `
    @if (workbook(); as wb) {
      <div class="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <!-- Worksheet Tabs -->
        <div
          class="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2"
        >
          <div
            class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
            role="tablist"
            aria-label="Workbook worksheets"
          >
            @for (sheet of wb.sheets; track sheet.name; let i = $index) {
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="activeSheetIndex() === i"
                (click)="selectSheet(i)"
                class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors"
                [class]="
                  activeSheetIndex() === i
                    ? 'bg-[var(--bg-surface)] text-blue-600 shadow-xs ring-1 ring-[var(--border-subtle)] dark:text-blue-400'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                "
              >
                <svg lucideFileSpreadsheet [size]="12"></svg>
                <span>{{ sheet.name }}</span>
              </button>
            }
          </div>

          @if (activeSheet(); as sheet) {
            @if (!sheet.isEmpty) {
              <span class="hidden shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-muted)] sm:inline-flex">
                {{ sheet.totalRows }} rows × {{ sheet.totalCols }} cols
              </span>
            }
          }
        </div>

        @if (activeSheet(); as sheet) {
          <!-- Truncation / Large Workbook Notice -->
          @if (sheet.truncatedRows || sheet.truncatedCols) {
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <div class="flex items-center gap-1.5">
                <svg lucideAlertTriangle [size]="14" class="shrink-0"></svg>
                <span>
                  Preview limited to the first {{ sheet.rows.length }} rows and
                  {{ sheet.columnHeaders.length }} columns (total: {{ sheet.totalRows }} ×
                  {{ sheet.totalCols }}).
                </span>
              </div>
              <button
                type="button"
                (click)="downloadRequested.emit()"
                class="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline"
              >
                <svg lucideDownload [size]="12"></svg>
                Download full workbook
              </button>
            </div>
          }

          @if (sheet.isEmpty) {
            <div class="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                <svg lucideFileSpreadsheet [size]="20"></svg>
              </div>
              <p class="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                Worksheet "{{ sheet.name }}" has no cell data
              </p>
              <p class="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                This sheet is empty or contains non-tabular elements (such as embedded charts or shapes).
              </p>
            </div>
          } @else {
            <!-- Scrollable Spreadsheet Grid -->
            <div
              class="flex-1 overflow-auto"
              [class.max-h-[54vh]]="expanded()"
              [class.max-h-[400px]]="!expanded()"
            >
              <table
                class="w-max min-w-full border-collapse text-left"
                [style.fontSize.px]="scaledFontSize()"
              >
                <thead class="sticky top-0 z-20 bg-[var(--bg-subtle)]">
                  <tr>
                    <th
                      scope="col"
                      class="sticky left-0 z-30 w-12 min-w-[44px] border-r border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-center text-[11px] font-semibold tabular-nums text-[var(--text-muted)]"
                    >
                      #
                    </th>
                    @for (colHeader of sheet.columnHeaders; track colHeader) {
                      <th
                        scope="col"
                        class="min-w-[110px] max-w-[260px] border-r border-b border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-[var(--text-secondary)]"
                      >
                        {{ colHeader }}
                      </th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of visibleRows(); track $index; let rowIdx = $index) {
                    <tr class="hover:bg-[var(--bg-hover)]">
                      <th
                        scope="row"
                        class="sticky left-0 z-10 border-r border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-center text-[11px] font-medium tabular-nums text-[var(--text-muted)]"
                      >
                        {{ rowNumberOffset() + rowIdx }}
                      </th>
                      @for (cell of row; track $index) {
                        <td
                          class="max-w-[280px] border-r border-b border-[var(--border-subtle)] px-2.5 py-1.5 align-top break-words whitespace-pre-wrap text-[var(--text-primary)]"
                          [class.text-[var(--text-muted)]]="cell === ''"
                        >
                          {{ cell || '\u00a0' }}
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <!-- Windowed Row Pagination for Large Datasets -->
            @if (totalRowPages() > 1) {
              <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                <span class="tabular-nums">
                  Showing rows
                  <strong class="font-semibold text-[var(--text-primary)]">{{ rowRangeStart() }}–{{ rowRangeEnd() }}</strong>
                  of {{ sheet.rows.length }} previewed
                </span>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    [disabled]="rowPageIndex() === 0"
                    (click)="prevRowPage()"
                    class="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
                  >
                    <svg lucideChevronLeft [size]="13"></svg>
                    Prev {{ pageSize }}
                  </button>
                  <button
                    type="button"
                    [disabled]="rowPageIndex() >= totalRowPages() - 1"
                    (click)="nextRowPage()"
                    class="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
                  >
                    Next {{ pageSize }}
                    <svg lucideChevronRight [size]="13"></svg>
                  </button>
                </div>
              </div>
            }
          }
        }
      </div>
    }
  `,
})
export class SpreadsheetPreviewComponent {
  readonly workbook = input.required<ParsedWorkbook>();
  readonly zoom = input<number>(100);
  readonly expanded = input<boolean>(false);
  readonly downloadRequested = output<void>();

  readonly activeSheetIndex = signal(0);
  readonly rowPageIndex = signal(0);
  readonly pageSize = ROWS_PER_PAGE;

  readonly activeSheet = computed<ParsedWorksheet | null>(() => {
    const sheets = this.workbook().sheets;
    const idx = Math.min(Math.max(0, this.activeSheetIndex()), Math.max(0, sheets.length - 1));
    return sheets[idx] ?? null;
  });

  readonly totalRowPages = computed(() => {
    const sheet = this.activeSheet();
    if (!sheet || sheet.rows.length === 0) return 1;
    return Math.ceil(sheet.rows.length / ROWS_PER_PAGE);
  });

  readonly visibleRows = computed(() => {
    const sheet = this.activeSheet();
    if (!sheet) return [];
    const start = this.rowPageIndex() * ROWS_PER_PAGE;
    return sheet.rows.slice(start, start + ROWS_PER_PAGE);
  });

  readonly rowNumberOffset = computed(() => {
    const sheet = this.activeSheet();
    const base = sheet?.startRowNumber ?? 1;
    return base + this.rowPageIndex() * ROWS_PER_PAGE;
  });

  readonly rowRangeStart = computed(() => this.rowPageIndex() * ROWS_PER_PAGE + 1);

  readonly rowRangeEnd = computed(() => {
    const total = this.activeSheet()?.rows.length ?? 0;
    return Math.min(total, (this.rowPageIndex() + 1) * ROWS_PER_PAGE);
  });

  readonly scaledFontSize = computed(() => Math.round((12.5 * this.zoom()) / 100 * 10) / 10);

  constructor() {
    effect(() => {
      this.workbook();
      untracked(() => {
        this.activeSheetIndex.set(0);
        this.rowPageIndex.set(0);
      });
    });
  }

  selectSheet(index: number): void {
    this.activeSheetIndex.set(index);
    this.rowPageIndex.set(0);
  }

  prevRowPage(): void {
    this.rowPageIndex.update((p) => Math.max(0, p - 1));
  }

  nextRowPage(): void {
    this.rowPageIndex.update((p) => Math.min(this.totalRowPages() - 1, p + 1));
  }
}
