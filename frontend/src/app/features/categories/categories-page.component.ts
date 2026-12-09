import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  LucideFolder,
  LucidePencil,
  LucidePlus,
  LucideRefreshCw,
  LucideSearch,
  LucideTrash,
  LucideX,
} from '@lucide/angular';
import { Category } from '../../core/models/category.model';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { extractApiErrorMessage, formatDate } from '../../shared/utils/formatters';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    ConfirmDialogComponent,
    LucideFolder,
    LucidePlus,
    LucidePencil,
    LucideTrash,
    LucideX,
    LucideRefreshCw,
    LucideSearch,
  ],
  template: `
    <div class="dms-page-enter space-y-5">
      <!-- Page Header -->
      <div class="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Document Categories
            </h2>
            <span class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
              {{ categories().length }} total
            </span>
          </div>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Organize repository files by department or classification. Assigned categories cannot be deleted.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="loadCategories()"
            [disabled]="loading()"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
            aria-label="Refresh categories"
          >
            <svg lucideRefreshCw [size]="14" [class.animate-spin]="loading()"></svg>
            <span class="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            (click)="openCreateModal()"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <svg lucidePlus [size]="15"></svg>
            <span>Add Category</span>
          </button>
        </div>
      </div>

      <!-- Filter Bar -->
      @if (!loading() && !error() && categories().length > 0) {
        <div class="dms-surface-card flex items-center justify-between gap-3 rounded-xl p-3.5">
          <div class="relative w-full max-w-sm">
            <svg
              lucideSearch
              [size]="15"
              class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
            ></svg>
            <input
              type="search"
              [ngModel]="filterQuery()"
              (ngModelChange)="filterQuery.set($event)"
              placeholder="Filter categories by name or description..."
              aria-label="Filter categories"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pr-8 pl-9 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            @if (filterQuery()) {
              <button
                type="button"
                (click)="filterQuery.set('')"
                class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                aria-label="Clear filter"
              >
                <svg lucideX [size]="14"></svg>
              </button>
            }
          </div>
          <span class="hidden shrink-0 text-xs tabular-nums text-[var(--text-muted)] sm:inline">
            Showing {{ filteredCategories().length }} of {{ categories().length }}
          </span>
        </div>
      }

      @if (loading()) {
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <div class="dms-surface-card h-36 animate-pulse rounded-xl p-5"></div>
          }
        </div>
      } @else if (error()) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl border-rose-200 dark:border-rose-800/70 p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <button
            type="button"
            (click)="loadCategories()"
            class="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 text-[13px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="14"></svg>
            Retry
          </button>
        </div>
      } @else if (categories().length === 0) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl p-12 text-center">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideFolder [size]="22"></svg>
          </div>
          <h3 class="mt-4 text-[15px] font-semibold text-[var(--text-primary)]">No categories yet</h3>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Create your first category to start organizing workspace documents.
          </p>
          <button
            type="button"
            (click)="openCreateModal()"
            class="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white hover:bg-blue-700"
          >
            <svg lucidePlus [size]="15"></svg>
            Add Category
          </button>
        </div>
      } @else if (filteredCategories().length === 0) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl p-12 text-center">
          <p class="text-sm font-semibold text-[var(--text-primary)]">
            No categories matching "{{ filterQuery() }}"
          </p>
          <button
            type="button"
            (click)="filterQuery.set('')"
            class="mt-3 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            Clear Filter
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (cat of filteredCategories(); track cat._id) {
            <div class="dms-surface-card flex flex-col justify-between rounded-xl p-5 transition-colors hover:border-[var(--border-strong)]">
              <div>
                <div class="flex items-start justify-between gap-3">
                  <div class="flex min-w-0 items-center gap-2.5">
                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                      <svg lucideFolder [size]="17"></svg>
                    </div>
                    <h3 class="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                      {{ cat.name }}
                    </h3>
                  </div>
                  <a
                    [routerLink]="['/documents']"
                    [queryParams]="{ category: cat._id }"
                    class="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)] hover:border-blue-300 hover:text-blue-600 dark:hover:border-blue-700 dark:hover:text-blue-400"
                    title="View documents in this category"
                  >
                    {{ cat.documentCount }} {{ cat.documentCount === 1 ? 'doc' : 'docs' }}
                  </a>
                </div>
                <p class="mt-3 text-[13px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                  {{ cat.description || 'No description provided.' }}
                </p>
              </div>

              <div class="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                <span class="text-xs tabular-nums text-[var(--text-muted)]">
                  Updated {{ formatDate(cat.updatedAt || cat.createdAt || '') }}
                </span>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    (click)="openEditModal(cat)"
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <svg lucidePencil [size]="13"></svg>
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="promptDelete(cat)"
                    [title]="
                      cat.documentCount > 0
                        ? 'Reassign or remove documents before deleting'
                        : 'Delete category'
                    "
                    class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-rose-700 hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-800/70 dark:hover:bg-rose-950/50"
                    [class.opacity-65]="cat.documentCount > 0"
                  >
                    <svg lucideTrash [size]="13"></svg>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- Add/Edit Category Modal -->
    @if (formModalOpen()) {
      <div
        class="dms-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        (click)="onModalBackdropClick($event)"
      >
        <div class="dms-modal-panel w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
            <h3 class="text-[15px] font-semibold text-[var(--text-primary)]">
              {{ editingCategory() ? 'Edit Category' : 'Create Category' }}
            </h3>
            <button
              type="button"
              (click)="closeFormModal()"
              class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              aria-label="Close modal"
            >
              <svg lucideX [size]="17"></svg>
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSaveCategory()" class="mt-4 space-y-4">
            <div>
              <label for="catName" class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Category Name <span class="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                id="catName"
                type="text"
                formControlName="name"
                placeholder="e.g., Legal & Compliance"
                class="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  Category name is required (max 60 characters).
                </p>
              }
            </div>

            <div>
              <label for="catDesc" class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Description
              </label>
              <textarea
                id="catDesc"
                rows="3"
                formControlName="description"
                placeholder="Describe what belongs in this category..."
                class="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                (click)="closeFormModal()"
                class="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="saving()"
                class="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                @if (saving()) {
                  <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                }
                {{ editingCategory() ? 'Save Changes' : 'Create Category' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!categoryToDelete()"
      title="Delete Category"
      [message]="deleteMessage()"
      confirmLabel="Delete Category"
      variant="danger"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="categoryToDelete.set(null)"
    />
  `,
})
export class CategoriesPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(CategoryService);
  private readonly toast = inject(ToastService);

  readonly categories = signal<Category[]>([]);
  readonly filterQuery = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly formModalOpen = signal(false);
  readonly editingCategory = signal<Category | null>(null);
  readonly saving = signal(false);

  readonly categoryToDelete = signal<Category | null>(null);
  readonly deleting = signal(false);

  readonly filteredCategories = computed(() => {
    const q = this.filterQuery().trim().toLowerCase();
    if (!q) return this.categories();
    return this.categories().filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description || '').toLowerCase().includes(q)
    );
  });

  readonly formatDate = formatDate;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(60)]],
    description: ['', [Validators.maxLength(250)]],
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.formModalOpen() && !this.saving()) {
      this.closeFormModal();
    }
  }

  onModalBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving()) {
      this.closeFormModal();
    }
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.error.set(null);
    this.categoryService.getCategories().subscribe({
      next: (cats) => {
        this.categories.set(cats);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractApiErrorMessage(err, 'Failed to load categories.'));
      },
    });
  }

  openCreateModal(): void {
    this.editingCategory.set(null);
    this.form.reset({ name: '', description: '' });
    this.formModalOpen.set(true);
  }

  openEditModal(cat: Category): void {
    this.editingCategory.set(cat);
    this.form.reset({ name: cat.name, description: cat.description || '' });
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
    this.editingCategory.set(null);
  }

  onSaveCategory(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = {
      name: this.form.controls.name.value.trim(),
      description: this.form.controls.description.value.trim(),
    };

    this.saving.set(true);
    const editing = this.editingCategory();

    const request$ = editing
      ? this.categoryService.updateCategory(editing._id, payload)
      : this.categoryService.createCategory(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeFormModal();
        this.toast.success(
          editing ? `Category "${payload.name}" updated.` : `Category "${payload.name}" created.`
        );
        this.loadCategories();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(extractApiErrorMessage(err, 'Failed to save category.'));
      },
    });
  }

  promptDelete(cat: Category): void {
    if (cat.documentCount > 0) {
      this.toast.error(
        `Cannot delete "${cat.name}" because ${cat.documentCount} document(s) are assigned to it.`,
        'Category In Use'
      );
      return;
    }
    this.categoryToDelete.set(cat);
  }

  deleteMessage(): string {
    const cat = this.categoryToDelete();
    return cat ? `Are you sure you want to delete the category "${cat.name}"?` : '';
  }

  confirmDelete(): void {
    const cat = this.categoryToDelete();
    if (!cat) return;

    this.deleting.set(true);
    this.categoryService.deleteCategory(cat._id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.categoryToDelete.set(null);
        this.toast.success(`Category "${cat.name}" deleted.`);
        this.loadCategories();
      },
      error: (err) => {
        this.deleting.set(false);
        this.categoryToDelete.set(null);
        this.toast.error(extractApiErrorMessage(err, 'Failed to delete category.'));
      },
    });
  }
}
