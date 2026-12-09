import { HttpEventType } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideCircleExclamationPoint,
  LucideFileText,
  LucideFileUp,
  LucideUpload,
  LucideUser,
  LucideX,
} from '@lucide/angular';
import { Category } from '../../core/models/category.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { DocumentService } from '../../core/services/document.service';
import { ToastService } from '../../core/services/toast.service';
import { extractApiErrorMessage, formatBytes } from '../../shared/utils/formatters';

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.png',
  '.jpg',
  '.jpeg',
]);
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

@Component({
  selector: 'app-upload-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideFileUp,
    LucideFileText,
    LucideUpload,
    LucideUser,
    LucideX,
    LucideCircleExclamationPoint,
  ],
  template: `
    <div class="mx-auto max-w-3xl space-y-6">
      <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div class="mb-6">
          <h2 class="text-lg font-semibold text-[var(--text-primary)]">Upload New Document</h2>
          <p class="mt-1 text-sm text-[var(--text-muted)]">
            Supported formats: PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG (max 10 MB). Duplicate files are detected automatically via SHA-256 checksum.
          </p>
        </div>

        @if (errorMessage()) {
          <div class="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
            <svg lucideCircleExclamationPoint [size]="18" class="mt-0.5 shrink-0"></svg>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
          <!-- Drag & Drop Zone -->
          <div>
            <label class="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              File Attachment <span class="text-rose-600 dark:text-rose-400">*</span>
            </label>

            @if (!selectedFile()) {
              <div
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
                (click)="fileInput.click()"
                class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors"
                [class]="
                  dragging()
                    ? 'border-blue-500 bg-blue-50/50 dark:border-blue-400 dark:bg-blue-950/35'
                    : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-blue-400 dark:hover:border-blue-500'
                "
              >
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <svg lucideFileUp [size]="24"></svg>
                </div>
                <p class="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                  Drag and drop your file here, or <span class="text-blue-600 dark:text-blue-400">browse</span>
                </p>
                <p class="mt-1 text-xs text-[var(--text-muted)]">
                  PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG up to 10 MB
                </p>
              </div>
            } @else {
              @if (selectedFile(); as file) {
                <div class="flex items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/40 dark:border-blue-800/70 dark:bg-blue-950/35 p-4">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                      <svg lucideFileText [size]="18"></svg>
                    </div>
                    <div class="min-w-0">
                      <p class="truncate text-sm font-semibold text-[var(--text-primary)]">{{ file.name }}</p>
                      <p class="text-xs text-[var(--text-muted)]">{{ formatBytes(file.size) }}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    [disabled]="uploading()"
                    (click)="clearFile()"
                    class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-50"
                    aria-label="Remove selected file"
                  >
                    <svg lucideX [size]="18"></svg>
                  </button>
                </div>
              }
            }

            <input
              #fileInput
              type="file"
              class="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
              (change)="onFileSelected($event)"
            />

            @if (fileError()) {
              <p class="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{{ fileError() }}</p>
            }
          </div>

          <!-- Document Name -->
          <div>
            <label for="docName" class="block text-sm font-medium text-[var(--text-secondary)]">
              Document Name <span class="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              id="docName"
              type="text"
              formControlName="name"
              placeholder="e.g., Q4 Vendor Service Agreement"
              class="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Document name is required (max 150 characters).</p>
            }
          </div>

          <!-- Category & Uploader -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="category" class="block text-sm font-medium text-[var(--text-secondary)]">
                Category <span class="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <select
                id="category"
                formControlName="category"
                class="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="" disabled>Select a category</option>
                @for (cat of categories(); track cat._id) {
                  <option [value]="cat._id">{{ cat.name }}</option>
                }
              </select>
              @if (form.controls.category.touched && form.controls.category.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Please select a category.</p>
              }
            </div>

            <div>
              <label class="block text-sm font-medium text-[var(--text-secondary)]">Uploaded By</label>
              <div class="mt-1.5 flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]">
                <svg lucideUser [size]="15" class="shrink-0 text-[var(--text-muted)]"></svg>
                <span class="truncate font-medium">{{ authService.currentUser()?.name }}</span>
                <span class="truncate text-xs text-[var(--text-muted)]">({{ authService.currentUser()?.email }})</span>
              </div>
            </div>
          </div>

          <!-- Description -->
          <div>
            <label for="description" class="block text-sm font-medium text-[var(--text-secondary)]">Description</label>
            <textarea
              id="description"
              rows="3"
              formControlName="description"
              placeholder="Optional summary or notes about this document..."
              class="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            ></textarea>
          </div>

          <!-- Progress Bar -->
          @if (uploading()) {
            <div class="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <div class="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>
                  {{ uploadProgress() < 100 ? 'Uploading file...' : 'Processing & storing in Cloudinary...' }}
                </span>
                <span>{{ uploadProgress() }}%</span>
              </div>
              <div class="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  class="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-200"
                  [style.width.%]="uploadProgress()"
                ></div>
              </div>
            </div>
          }

          <!-- Actions -->
          <div class="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-5">
            <a
              routerLink="/documents"
              class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </a>
            <button
              type="submit"
              [disabled]="uploading()"
              class="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
            >
              <svg lucideUpload [size]="16"></svg>
              <span>{{ uploading() ? 'Uploading...' : 'Upload Document' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class UploadPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly documentService = inject(DocumentService);
  private readonly categoryService = inject(CategoryService);
  readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly categories = signal<Category[]>([]);
  readonly selectedFile = signal<File | null>(null);
  readonly dragging = signal(false);
  readonly uploading = signal(false);
  readonly uploadProgress = signal(0);
  readonly fileError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly formatBytes = formatBytes;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    category: ['', [Validators.required]],
    description: ['', [Validators.maxLength(1000)]],
  });

  ngOnInit(): void {
    this.categoryService.getCategories().subscribe({
      next: (cats) => {
        this.categories.set(cats);
        if (cats.length > 0 && !this.form.controls.category.value) {
          this.form.controls.category.setValue(cats[0]._id);
        }
      },
      error: (err) => {
        this.toast.error(extractApiErrorMessage(err, 'Failed to load categories.'));
      },
    });
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleFile(file);
    }
    input.value = '';
  }

  clearFile(): void {
    this.selectedFile.set(null);
    this.fileError.set(null);
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (!this.selectedFile()) {
      this.fileError.set('Please attach a document file.');
    }

    if (this.form.invalid || !this.selectedFile() || this.fileError()) {
      this.form.markAllAsTouched();
      return;
    }

    const file = this.selectedFile()!;
    const { name, category, description } = this.form.getRawValue();

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('category', category);
    formData.append('description', description.trim());
    formData.append('file', file);

    this.uploading.set(true);
    this.uploadProgress.set(0);

    this.documentService.uploadDocument(formData).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress.set(Math.round((100 * event.loaded) / event.total));
        } else if (event.type === HttpEventType.Response) {
          this.uploading.set(false);
          this.toast.success(`"${name.trim()}" uploaded to cloud storage.`);
          this.router.navigate(['/documents']);
        }
      },
      error: (err) => {
        this.uploading.set(false);
        this.uploadProgress.set(0);
        const msg = extractApiErrorMessage(err, 'Document upload failed.');
        this.errorMessage.set(msg);
        this.toast.error(msg, 'Upload Failed');
      },
    });
  }

  private handleFile(file: File): void {
    this.fileError.set(null);
    this.errorMessage.set(null);

    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      this.selectedFile.set(null);
      this.fileError.set(
        `Unsupported file format "${ext || 'unknown'}". Allowed: PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG.`
      );
      return;
    }

    if (file.size <= 0) {
      this.selectedFile.set(null);
      this.fileError.set('Selected file is empty.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      this.selectedFile.set(null);
      this.fileError.set('File exceeds the 10 MB maximum size limit.');
      return;
    }

    this.selectedFile.set(file);

    if (!this.form.controls.name.value.trim()) {
      const baseName = dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name;
      this.form.controls.name.setValue(baseName.replace(/[_-]+/g, ' ').trim());
    }
  }
}
