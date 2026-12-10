import { HttpEventType } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideCircleExclamationPoint,
  LucideFileUp,
  LucideShieldCheck,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { Category } from '../../core/models/category.model';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { DocumentService } from '../../core/services/document.service';
import { ToastService } from '../../core/services/toast.service';
import { FileTypeBadgeComponent } from '../../shared/components/file-type-badge/file-type-badge.component';
import { FileTypeIconComponent } from '../../shared/components/file-type-icon/file-type-icon.component';
import {
  extractApiErrorMessage,
  formatBytes,
  getInitials,
} from '../../shared/utils/formatters';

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
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

@Component({
  selector: 'app-upload-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FileTypeBadgeComponent,
    FileTypeIconComponent,
    LucideFileUp,
    LucideUpload,
    LucideX,
    LucideCircleExclamationPoint,
    LucideShieldCheck,
  ],
  template: `
    <div class="dms-page-enter mx-auto max-w-3xl space-y-5">
      <!-- Page Header -->
      <div class="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
        <div>
          <h2 class="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Upload New Document
          </h2>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Files are checksummed with SHA-256 to prevent duplicates and stored privately in Cloudinary.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          <span class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1">
            Max 10 MB
          </span>
          <span class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1">
            <svg lucideShieldCheck [size]="12" class="text-blue-600 dark:text-blue-400"></svg>
            SHA-256 Guard
          </span>
        </div>
      </div>

      <div class="dms-surface-card rounded-xl p-5 sm:p-6">
        @if (errorMessage()) {
          <div class="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-[13px] text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
            <svg lucideCircleExclamationPoint [size]="17" class="mt-0.5 shrink-0"></svg>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
          <!-- Drag & Drop Upload Zone -->
          <div>
            <div class="mb-2 flex items-center justify-between gap-2">
              <label class="text-[13px] font-medium text-[var(--text-secondary)]">
                File Attachment <span class="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <span class="text-[11px] text-[var(--text-muted)]">
                PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG
              </span>
            </div>

            @if (!selectedFile()) {
              <div
                role="button"
                tabindex="0"
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
                (click)="fileInput.click()"
                (keydown.enter)="fileInput.click()"
                (keydown.space)="$event.preventDefault(); fileInput.click()"
                class="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                [class]="
                  dragging()
                    ? 'border-blue-500 bg-blue-50/60 dark:border-blue-400 dark:bg-blue-950/35'
                    : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-blue-400 hover:bg-blue-50/25 dark:hover:border-blue-500 dark:hover:bg-blue-950/20'
                "
              >
                <div class="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50 text-blue-600 transition-transform duration-150 group-hover:scale-105 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400">
                  <svg lucideFileUp [size]="22"></svg>
                </div>
                <p class="mt-3.5 text-sm font-semibold text-[var(--text-primary)]">
                  Drop your file here, or
                  <span class="text-blue-600 underline decoration-blue-600/30 underline-offset-2 dark:text-blue-400">
                    browse computer
                  </span>
                </p>
                <p class="mt-1 text-xs text-[var(--text-muted)]">
                  Single file upload up to 10 MB · Instant duplicate checksum check
                </p>
                <span class="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] shadow-xs">
                  Select File
                </span>
              </div>
            } @else {
              @if (selectedFile(); as file) {
                <div class="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-800/70 dark:bg-blue-950/30">
                  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex min-w-0 items-center gap-3.5">
                      @if (selectedImagePreviewUrl()) {
                        <img
                          [src]="selectedImagePreviewUrl()"
                          [alt]="file.name"
                          class="h-12 w-12 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] object-cover"
                        />
                      } @else {
                        <app-file-type-icon [fileType]="selectedFileExtension()" size="lg" />
                      }

                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <p class="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {{ file.name }}
                          </p>
                          <app-file-type-badge [fileType]="selectedFileExtension()" />
                        </div>
                        <p class="mt-0.5 text-xs tabular-nums text-[var(--text-muted)]">
                          {{ formatBytes(file.size) }} ({{ sizeLimitPercentage() }}% of 10 MB limit)
                        </p>
                      </div>
                    </div>

                    <div class="flex shrink-0 items-center justify-end gap-1.5">
                      <button
                        type="button"
                        [disabled]="uploading()"
                        (click)="fileInput.click()"
                        class="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        [disabled]="uploading()"
                        (click)="clearFile()"
                        class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-50"
                        aria-label="Remove selected file"
                      >
                        <svg lucideX [size]="16"></svg>
                      </button>
                    </div>
                  </div>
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
              <p class="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{{ fileError() }}</p>
            }
          </div>

          <!-- Document Name -->
          <div>
            <label for="docName" class="block text-[13px] font-medium text-[var(--text-secondary)]">
              Document Name <span class="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              id="docName"
              type="text"
              formControlName="name"
              placeholder="e.g., Q4 Vendor Service Agreement"
              class="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">
                Document name is required (max 150 characters).
              </p>
            }
          </div>

          <!-- Category & Verified Uploader -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="category" class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Category <span class="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <select
                id="category"
                formControlName="category"
                class="mt-1.5 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 text-[13.5px] text-[var(--text-primary)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="" disabled>Select a category</option>
                @for (cat of categories(); track cat._id) {
                  <option [value]="cat._id">
                    {{ cat.name }} ({{ cat.documentCount }} {{ cat.documentCount === 1 ? 'doc' : 'docs' }})
                  </option>
                }
              </select>
              @if (form.controls.category.touched && form.controls.category.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Please select a category.</p>
              }
            </div>

            <div>
              <label class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Uploaded By
              </label>
              <div class="mt-1.5 flex h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px]">
                <div class="flex min-w-0 items-center gap-2">
                  <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-semibold text-[var(--text-secondary)]">
                    {{ getInitials(authService.currentUser()?.name) }}
                  </span>
                  <span class="truncate font-medium text-[var(--text-primary)]">
                    {{ authService.currentUser()?.name }}
                  </span>
                </div>
                <span class="shrink-0 truncate text-[11px] text-[var(--text-muted)]">
                  {{ authService.currentUser()?.email }}
                </span>
              </div>
            </div>
          </div>

          <!-- Description -->
          <div>
            <div class="flex items-center justify-between">
              <label for="description" class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Description
              </label>
              <span class="text-[11px] tabular-nums text-[var(--text-muted)]">
                {{ descriptionLength() }} / 1000
              </span>
            </div>
            <textarea
              id="description"
              rows="3"
              formControlName="description"
              placeholder="Optional summary, department tags, or notes about this document..."
              class="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            ></textarea>
          </div>

          <!-- Upload Progress -->
          @if (uploading()) {
            <div class="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <div class="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>
                  {{ uploadProgress() < 100 ? 'Uploading file bytes...' : 'Computing SHA-256 & saving to Cloudinary...' }}
                </span>
                <span class="tabular-nums font-semibold text-[var(--text-primary)]">{{ uploadProgress() }}%</span>
              </div>
              <div class="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  class="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-200"
                  [style.width.%]="uploadProgress()"
                ></div>
              </div>
            </div>
          }

          <!-- Form Footer -->
          <div class="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <a
              [routerLink]="returnToMyDocuments() ? '/my-documents' : '/documents'"
              class="inline-flex h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </a>
            <button
              type="submit"
              [disabled]="uploading()"
              class="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4.5 text-[13px] font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
            >
              @if (uploading()) {
                <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                <span>Uploading...</span>
              } @else {
                <svg lucideUpload [size]="15"></svg>
                <span>Upload Document</span>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class UploadPageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly documentService = inject(DocumentService);
  private readonly categoryService = inject(CategoryService);
  readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly categories = signal<Category[]>([]);
  readonly selectedFile = signal<File | null>(null);
  readonly selectedImagePreviewUrl = signal<string | null>(null);
  readonly dragging = signal(false);
  readonly uploading = signal(false);
  readonly uploadProgress = signal(0);
  readonly fileError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly returnToMyDocuments = signal(false);

  readonly selectedFileExtension = computed(() => {
    const file = this.selectedFile();
    if (!file) return 'FILE';
    const dotIdx = file.name.lastIndexOf('.');
    return dotIdx >= 0 ? file.name.slice(dotIdx + 1).toUpperCase() : 'FILE';
  });

  readonly sizeLimitPercentage = computed(() => {
    const file = this.selectedFile();
    if (!file) return 0;
    return Math.max(1, Math.min(100, Math.round((file.size / MAX_SIZE_BYTES) * 100)));
  });

  readonly formatBytes = formatBytes;
  readonly getInitials = getInitials;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    category: ['', [Validators.required]],
    description: ['', [Validators.maxLength(1000)]],
  });

  descriptionLength(): number {
    return (this.form.controls.description.value || '').length;
  }

  ngOnInit(): void {
    this.returnToMyDocuments.set(
      this.route.snapshot.queryParamMap.get('returnTo') === 'my-documents'
    );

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

  ngOnDestroy(): void {
    this.revokeImagePreview();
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
    this.revokeImagePreview();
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
          this.router.navigate([
            this.returnToMyDocuments() ? '/my-documents' : '/documents',
          ]);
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
    this.revokeImagePreview();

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

    if (IMAGE_EXTENSIONS.has(ext) && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      try {
        this.selectedImagePreviewUrl.set(URL.createObjectURL(file));
      } catch {
        this.selectedImagePreviewUrl.set(null);
      }
    }

    if (!this.form.controls.name.value.trim()) {
      const baseName = dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name;
      this.form.controls.name.setValue(baseName.replace(/[_-]+/g, ' ').trim());
    }
  }

  private revokeImagePreview(): void {
    const existing = this.selectedImagePreviewUrl();
    if (existing && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try {
        URL.revokeObjectURL(existing);
      } catch {
        // Ignore cleanup errors
      }
      this.selectedImagePreviewUrl.set(null);
    }
  }
}
