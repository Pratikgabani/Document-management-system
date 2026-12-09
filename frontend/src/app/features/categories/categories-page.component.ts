import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideFolder,
  LucidePencil,
  LucidePlus,
  LucideRefreshCw,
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
    ReactiveFormsModule,
    ConfirmDialogComponent,
    LucideFolder,
    LucidePlus,
    LucidePencil,
    LucideTrash,
    LucideX,
    LucideRefreshCw,
  ],
  template: `
    <div class="space-y-5">
      <!-- Header Bar -->
      <div class="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
        <div>
          <h2 class="text-lg font-semibold text-[var(--text-primary)]">Document Categories</h2>
          <p class="mt-0.5 text-sm text-[var(--text-muted)]">
            Organize documents by category. Categories with assigned documents cannot be deleted.
          </p>
        </div>
        <button
          type="button"
          (click)="openCreateModal()"
          class="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
        >
          <svg lucidePlus [size]="16"></svg>
          <span>Add Category</span>
        </button>
      </div>

      @if (loading()) {
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (i of [1, 2, 3, 4, 5]; track i) {
            <div class="h-36 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"></div>
          }
        </div>
      } @else if (error()) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-rose-200 dark:border-rose-800/70 bg-[var(--bg-surface)] p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <button
            type="button"
            (click)="loadCategories()"
            class="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="15"></svg>
            Retry
          </button>
        </div>
      } @else if (categories().length === 0) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideFolder [size]="24"></svg>
          </div>
          <h3 class="mt-4 text-base font-semibold text-[var(--text-primary)]">No categories yet</h3>
          <p class="mt-1 text-sm text-[var(--text-muted)]">Create your first category to start organizing documents.</p>
          <button
            type="button"
            (click)="openCreateModal()"
            class="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <svg lucidePlus [size]="16"></svg>
            Add Category
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (cat of categories(); track cat._id) {
            <div class="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-shadow hover:shadow-sm">
              <div>
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                      <svg lucideFolder [size]="18"></svg>
                    </div>
                    <h3 class="truncate text-base font-semibold text-[var(--text-primary)]">{{ cat.name }}</h3>
                  </div>
                  <span class="shrink-0 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {{ cat.documentCount }} {{ cat.documentCount === 1 ? 'doc' : 'docs' }}
                  </span>
                </div>
                <p class="mt-3 text-sm text-[var(--text-secondary)] line-clamp-2">
                  {{ cat.description || 'No description provided.' }}
                </p>
              </div>

              <div class="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                <span class="text-xs text-[var(--text-muted)]">
                  Updated {{ formatDate(cat.updatedAt || cat.createdAt || '') }}
                </span>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    (click)="openEditModal(cat)"
                    class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  >
                    <svg lucidePencil [size]="13"></svg>
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="promptDelete(cat)"
                    class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-800/70 dark:hover:bg-rose-950/50"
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

    <!-- Add/Edit Modal -->
    @if (formModalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 dark:bg-black/65 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
      >
        <div class="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
          <div class="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
            <h3 class="text-base font-semibold text-[var(--text-primary)]">
              {{ editingCategory() ? 'Edit Category' : 'Add Category' }}
            </h3>
            <button
              type="button"
              (click)="closeFormModal()"
              class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <svg lucideX [size]="18"></svg>
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSaveCategory()" class="mt-4 space-y-4">
            <div>
              <label for="catName" class="block text-sm font-medium text-[var(--text-secondary)]">
                Category Name <span class="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                id="catName"
                type="text"
                formControlName="name"
                placeholder="e.g., Legal & Compliance"
                class="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Category name is required (max 60 characters).</p>
              }
            </div>

            <div>
              <label for="catDesc" class="block text-sm font-medium text-[var(--text-secondary)]">Description</label>
              <textarea
                id="catDesc"
                rows="3"
                formControlName="description"
                placeholder="Describe what belongs in this category..."
                class="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                (click)="closeFormModal()"
                class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="saving()"
                class="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                @if (saving()) {
                  <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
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
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly formModalOpen = signal(false);
  readonly editingCategory = signal<Category | null>(null);
  readonly saving = signal(false);

  readonly categoryToDelete = signal<Category | null>(null);
  readonly deleting = signal(false);

  readonly formatDate = formatDate;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(60)]],
    description: ['', [Validators.maxLength(250)]],
  });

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
