import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideCalendar,
  LucideDownload,
  LucideEye,
  LucideFileSpreadsheet,
  LucideFileText,
  LucideFiles,
  LucideFolder,
  LucideFolderOpen,
  LucideHardDrive,
  LucideSearch,
  LucideShieldCheck,
  LucideUpload,
} from '@lucide/angular';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';

interface PreviewMetric {
  label: string;
  value: string;
  hint: string;
  icon: 'files' | 'calendar' | 'folder' | 'drive';
  toneClass: string;
}

interface PreviewDocItem {
  name: string;
  category: string;
  type: 'PDF' | 'DOCX' | 'XLSX' | 'PNG';
  size: string;
  uploader: string;
  date: string;
  badgeClass: string;
}

interface PreviewCategoryItem {
  name: string;
  count: string;
}

interface FeatureItem {
  title: string;
  description: string;
  icon: 'folder' | 'search' | 'eye' | 'shield';
}

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    RouterLink,
    ThemeToggleComponent,
    LucideArrowRight,
    LucideFiles,
    LucideCalendar,
    LucideFolder,
    LucideFolderOpen,
    LucideHardDrive,
    LucideFileText,
    LucideFileSpreadsheet,
    LucideSearch,
    LucideEye,
    LucideShieldCheck,
    LucideUpload,
    LucideDownload,
  ],
  template: `
    <div
      id="top"
      class="flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-app)] text-[var(--text-primary)]"
    >
      <!-- Navigation Bar -->
      <header
        class="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md"
      >
        <nav
          aria-label="Primary Navigation"
          class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8"
        >
          <a
            routerLink="/"
            class="group flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:gap-2.5"
          >
            <div
              class="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs transition-transform duration-150 group-hover:scale-[1.03] sm:h-8 sm:w-8"
            >
              <svg lucideFileText [size]="15"></svg>
            </div>
            <span
              class="whitespace-nowrap text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:text-[15px]"
            >
              DocVault
            </span>
          </a>

          <div class="hidden items-center gap-6 md:flex">
            <a
              href="#product-preview"
              class="text-[13px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              Product Preview
            </a>
            <a
              href="#features"
              class="text-[13px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              Features
            </a>
          </div>

          <div class="flex shrink-0 items-center gap-1 sm:gap-2.5">
            <app-theme-toggle variant="compact" />
            <a
              routerLink="/login"
              class="whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] sm:px-3"
            >
              Login
            </a>
            <a
              routerLink="/register"
              class="inline-flex whitespace-nowrap items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[13px] font-medium text-white shadow-xs transition-[background-color,transform,box-shadow] duration-150 hover:bg-blue-700 active:scale-[0.99] sm:px-4 sm:py-2"
            >
              <span>Get Started</span>
            </a>
          </div>
        </nav>
      </header>

      <main class="flex-1">
        <!-- Hero Section -->
        <section
          class="dms-auth-backdrop relative border-b border-[var(--border-subtle)] pt-14 pb-16 sm:pt-20 sm:pb-20 lg:pt-24 lg:pb-24"
        >
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_75%_60%_at_50%_0%,rgba(37,99,235,0.09),transparent)] dark:bg-[radial-gradient(ellipse_75%_60%_at_50%_0%,rgba(59,130,246,0.16),transparent)]"
          ></div>

          <div class="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div class="dms-landing-enter mx-auto max-w-3xl text-center">
              <div
                class="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)] shadow-2xs"
              >
                <svg lucideShieldCheck [size]="14" class="text-blue-600 dark:text-blue-400"></svg>
                <span>Centralized Document Workspace</span>
              </div>

              <h1
                class="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.12]"
              >
                Your Documents. Organized. Secure. Accessible.
              </h1>

              <p
                class="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-[17px]"
              >
                Manage, organize, and access all your important documents from one centralized
                platform. Upload, store, preview, and manage your files with ease.
              </p>

              <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  routerLink="/register"
                  class="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-[14px] font-medium text-white shadow-sm transition-[background-color,box-shadow,transform] duration-150 hover:bg-blue-700 hover:shadow-md sm:w-auto"
                >
                  <span>Get Started</span>
                  <svg
                    lucideArrowRight
                    [size]="16"
                    class="transition-transform duration-150 group-hover:translate-x-0.5"
                  ></svg>
                </a>

                <a
                  routerLink="/login"
                  class="inline-flex w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-2.5 text-[14px] font-medium text-[var(--text-primary)] shadow-2xs transition-[background-color,border-color] duration-150 hover:bg-[var(--bg-hover)] sm:w-auto"
                >
                  Login
                </a>
              </div>

              <p class="mt-5 text-[13px] font-medium text-[var(--text-muted)]">
                One place for everything you need to keep organized.
              </p>
            </div>

            <!-- Product Preview -->
            <div id="product-preview" class="dms-landing-preview-enter mt-12 scroll-mt-24 sm:mt-16">
              <figure
                aria-label="Visual preview of the DocVault dashboard and document repository"
                class="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl dark:shadow-black/50"
              >
                <!-- Window Chrome Bar -->
                <div
                  class="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75 px-4 py-2.5"
                >
                  <div class="flex items-center gap-1.5" aria-hidden="true">
                    <span class="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                    <span class="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                    <span class="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                  </div>
                  <div
                    class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-0.5 text-[11px] font-medium text-[var(--text-muted)]"
                  >
                    docvault / dashboard
                  </div>
                  <span
                    class="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    Preview
                  </span>
                </div>

                <!-- Workspace Mockup Grid -->
                <div class="grid select-none lg:grid-cols-[215px_1fr]">
                  <!-- Sidebar Preview -->
                  <div
                    class="hidden flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:flex"
                  >
                    <div class="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3.5">
                      <span
                        class="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white"
                      >
                        <svg lucideFileText [size]="14"></svg>
                      </span>
                      <div class="leading-tight">
                        <div class="text-[13px] font-semibold text-[var(--text-primary)]">
                          DocVault
                        </div>
                        <div class="text-[10px] text-[var(--text-muted)]">Cloud Workspace</div>
                      </div>
                    </div>

                    <div class="mt-4 space-y-1 text-[12px]">
                      <div
                        class="mb-1.5 px-2 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase"
                      >
                        Workspace
                      </div>
                      <div
                        class="flex items-center gap-2 rounded-md bg-blue-50 px-2.5 py-1.5 font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                      >
                        <svg lucideFiles [size]="14"></svg>
                        <span>Dashboard</span>
                      </div>
                      <div
                        class="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[var(--text-secondary)]"
                      >
                        <svg lucideFolderOpen [size]="14"></svg>
                        <span>All Documents</span>
                      </div>
                      <div
                        class="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[var(--text-secondary)]"
                      >
                        <svg lucideFolder [size]="14"></svg>
                        <span>Categories</span>
                      </div>
                      <div
                        class="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[var(--text-secondary)]"
                      >
                        <svg lucideUpload [size]="14"></svg>
                        <span>Upload Document</span>
                      </div>
                    </div>
                  </div>

                  <!-- Dashboard Canvas Preview -->
                  <div class="bg-[var(--bg-app)]/70 p-4 sm:p-6">
                    <div
                      class="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <h2 class="text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
                          Repository Overview
                        </h2>
                        <p class="text-[12px] text-[var(--text-muted)]">
                          Live metrics, recent uploads, and organized categories
                        </p>
                      </div>
                      <div
                        class="inline-flex w-fit items-center gap-1.5 rounded-lg bg-blue-600/10 px-3 py-1.5 text-[12px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                      >
                        <svg lucideUpload [size]="13"></svg>
                        <span>Upload Document</span>
                      </div>
                    </div>

                    <!-- Summary Cards -->
                    <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
                      @for (metric of previewMetrics; track metric.label) {
                        <div
                          class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-2xs"
                        >
                          <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-medium text-[var(--text-muted)]">
                              {{ metric.label }}
                            </span>
                            <span
                              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                              [class]="metric.toneClass"
                            >
                              @switch (metric.icon) {
                                @case ('files') {
                                  <svg lucideFiles [size]="14"></svg>
                                }
                                @case ('calendar') {
                                  <svg lucideCalendar [size]="14"></svg>
                                }
                                @case ('folder') {
                                  <svg lucideFolder [size]="14"></svg>
                                }
                                @case ('drive') {
                                  <svg lucideHardDrive [size]="14"></svg>
                                }
                              }
                            </span>
                          </div>
                          <div
                            class="tabular-nums mt-2 text-lg font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl"
                          >
                            {{ metric.value }}
                          </div>
                          <div class="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {{ metric.hint }}
                          </div>
                        </div>
                      }
                    </div>

                    <!-- Recent Uploads + Categories -->
                    <div class="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                      <!-- Recent Documents Table Preview -->
                      <div
                        class="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xs"
                      >
                        <div
                          class="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3"
                        >
                          <div>
                            <div class="text-[13px] font-semibold text-[var(--text-primary)]">
                              Recent Uploads
                            </div>
                            <div class="text-[11px] text-[var(--text-muted)]">
                              Latest files added to your workspace
                            </div>
                          </div>
                          <span class="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                            All Documents
                          </span>
                        </div>

                        <div class="divide-y divide-[var(--border-subtle)]">
                          @for (doc of previewDocuments; track doc.name) {
                            <div
                              class="flex items-center justify-between gap-3 px-4 py-2.5 text-left"
                            >
                              <div class="flex min-w-0 items-center gap-2.5">
                                <span
                                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                                >
                                  @if (doc.type === 'XLSX') {
                                    <svg lucideFileSpreadsheet [size]="15"></svg>
                                  } @else {
                                    <svg lucideFileText [size]="15"></svg>
                                  }
                                </span>
                                <div class="min-w-0">
                                  <div
                                    class="truncate text-[13px] font-medium text-[var(--text-primary)]"
                                  >
                                    {{ doc.name }}
                                  </div>
                                  <div class="text-[11px] text-[var(--text-muted)]">
                                    {{ doc.category }} · {{ doc.uploader }} · {{ doc.date }}
                                  </div>
                                </div>
                              </div>

                              <div class="flex shrink-0 items-center gap-2.5">
                                <span
                                  class="rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide"
                                  [class]="doc.badgeClass"
                                >
                                  {{ doc.type }}
                                </span>
                                <span
                                  class="tabular-nums hidden text-[11px] text-[var(--text-muted)] sm:inline"
                                >
                                  {{ doc.size }}
                                </span>
                                <span
                                  class="hidden items-center gap-1 text-[var(--text-muted)] sm:inline-flex"
                                >
                                  <svg lucideEye [size]="13"></svg>
                                  <svg lucideDownload [size]="13"></svg>
                                </span>
                              </div>
                            </div>
                          }
                        </div>
                      </div>

                      <!-- Categories Overview Preview -->
                      <div
                        class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xs"
                      >
                        <div
                          class="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3"
                        >
                          <div>
                            <div class="text-[13px] font-semibold text-[var(--text-primary)]">
                              Document Categories
                            </div>
                            <div class="text-[11px] text-[var(--text-muted)]">
                              Structured folders across teams
                            </div>
                          </div>
                          <span class="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                            Manage
                          </span>
                        </div>

                        <div class="divide-y divide-[var(--border-subtle)]">
                          @for (category of previewCategories; track category.name) {
                            <div class="flex items-center justify-between px-4 py-3">
                              <div class="flex items-center gap-2.5">
                                <span
                                  class="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
                                >
                                  <svg lucideFolder [size]="14"></svg>
                                </span>
                                <span class="text-[13px] font-medium text-[var(--text-primary)]">
                                  {{ category.name }}
                                </span>
                              </div>
                              <span
                                class="tabular-nums rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                              >
                                {{ category.count }}
                              </span>
                            </div>
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </figure>
            </div>
          </div>
        </section>

        <!-- Key Features Section -->
        <section id="features" class="scroll-mt-20 py-16 sm:py-20 lg:py-24">
          <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div class="mx-auto max-w-2xl text-center">
              <p
                class="text-[12px] font-semibold tracking-wider text-blue-600 uppercase dark:text-blue-400"
              >
                Core Capabilities
              </p>
              <h2
                class="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl"
              >
                Built for dependable document management
              </h2>
              <p class="mt-3 text-[14px] leading-relaxed text-[var(--text-muted)] sm:text-[15px]">
                Everything essential to upload, organize, inspect, and control access to your files.
              </p>
            </div>

            <div class="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
              @for (feature of features; track feature.title) {
                <article
                  class="dms-surface-card group flex flex-col rounded-xl p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 dark:hover:border-blue-400/40"
                >
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-950/60 dark:text-blue-400 dark:group-hover:bg-blue-600 dark:group-hover:text-white"
                  >
                    @switch (feature.icon) {
                      @case ('folder') {
                        <svg lucideFolder [size]="18"></svg>
                      }
                      @case ('search') {
                        <svg lucideSearch [size]="18"></svg>
                      }
                      @case ('eye') {
                        <svg lucideEye [size]="18"></svg>
                      }
                      @case ('shield') {
                        <svg lucideShieldCheck [size]="18"></svg>
                      }
                    }
                  </div>
                  <h3 class="mt-4 text-[15px] font-semibold text-[var(--text-primary)]">
                    {{ feature.title }}
                  </h3>
                  <p class="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
                    {{ feature.description }}
                  </p>
                </article>
              }
            </div>
          </div>
        </section>
      </main>

      <!-- Minimal Footer -->
      <footer class="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div
          class="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
        >
          <div class="flex flex-col gap-2">
            <div class="flex items-center gap-2.5">
              <div
                class="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs"
              >
                <svg lucideFileText [size]="14"></svg>
              </div>
              <span class="text-[14px] font-semibold tracking-tight text-[var(--text-primary)]">
                DocVault
              </span>
            </div>
            <p class="text-[13px] text-[var(--text-muted)]">
              Centralized document storage, preview, and access control for your workspace.
            </p>
          </div>

          <div class="flex flex-col gap-2 sm:items-end">
            <div class="flex items-center gap-4 text-[13px] font-medium">
              <a
                routerLink="/login"
                class="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                Login
              </a>
              <a
                routerLink="/register"
                class="text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Get Started
              </a>
            </div>
            <p class="text-[12px] text-[var(--text-muted)]">
              © 2026 DocVault. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class LandingPageComponent {
  readonly previewMetrics: readonly PreviewMetric[] = [
    {
      label: 'Total Documents',
      value: '128',
      hint: 'Organized in workspace',
      icon: 'files',
      toneClass: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Uploaded This Month',
      value: '24',
      hint: 'Active monthly additions',
      icon: 'calendar',
      toneClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Categories',
      value: '6',
      hint: 'Structured collections',
      icon: 'folder',
      toneClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
    },
    {
      label: 'Storage Used',
      value: '418 MB',
      hint: 'Cloud asset storage',
      icon: 'drive',
      toneClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
    },
  ];

  readonly previewDocuments: readonly PreviewDocItem[] = [
    {
      name: 'Q4_Financial_Report.pdf',
      category: 'Finance',
      type: 'PDF',
      size: '2.4 MB',
      uploader: 'A. Patel',
      date: 'Today',
      badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    },
    {
      name: 'Client_Service_Agreement.docx',
      category: 'Legal & Contracts',
      type: 'DOCX',
      size: '840 KB',
      uploader: 'R. Mehta',
      date: 'Yesterday',
      badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
    },
    {
      name: 'Annual_Budget_2026.xlsx',
      category: 'Operations',
      type: 'XLSX',
      size: '1.2 MB',
      uploader: 'S. Kulkarni',
      date: '2 days ago',
      badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      name: 'System_Architecture_Diagram.png',
      category: 'Engineering',
      type: 'PNG',
      size: '1.9 MB',
      uploader: 'A. Patel',
      date: '4 days ago',
      badgeClass: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
    },
  ];

  readonly previewCategories: readonly PreviewCategoryItem[] = [
    { name: 'Finance', count: '42 files' },
    { name: 'Legal & Contracts', count: '31 files' },
    { name: 'Operations', count: '29 files' },
    { name: 'Engineering', count: '26 files' },
  ];

  readonly features: readonly FeatureItem[] = [
    {
      title: 'Centralized Document Storage',
      description: 'Keep your documents organized in one place.',
      icon: 'folder',
    },
    {
      title: 'Easy Document Access',
      description: 'Find and access uploaded documents conveniently.',
      icon: 'search',
    },
    {
      title: 'Document Preview',
      description: 'Preview supported documents before downloading.',
      icon: 'eye',
    },
    {
      title: 'Secure Management',
      description: 'Authentication and controlled access to documents.',
      icon: 'shield',
    },
  ];
}
