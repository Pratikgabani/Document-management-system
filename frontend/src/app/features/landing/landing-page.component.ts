import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideEye,
  LucideFolder,
  LucideSearch,
  LucideShieldCheck,
} from '@lucide/angular';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';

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
    LucideFolder,
    LucideSearch,
    LucideEye,
    LucideShieldCheck,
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
            <img
              src="/docvault-logo.svg"
              alt="DocVault logo"
              class="h-9 w-9 shrink-0 object-contain transition-transform duration-150 group-hover:scale-[1.03] sm:h-10 sm:w-10"
            />
            <span
              class="whitespace-nowrap text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:text-[15px]"
            >
              DocVault
            </span>
          </a>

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

      <main class="flex flex-1 flex-col">
        <!-- Hero Section -->
        <section
          class="dms-auth-backdrop relative border-b border-[var(--border-subtle)] pt-16 pb-16 sm:pt-24 sm:pb-20 lg:pt-28 lg:pb-24"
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
          </div>
        </section>

        <!-- Key Features Section -->
        <section id="features" class="flex-1 scroll-mt-20 py-14 sm:py-16 lg:py-20">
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
            <a routerLink="/" class="flex w-fit items-center gap-2.5">
              <img
                src="/docvault-logo.svg"
                alt="DocVault logo"
                class="h-8 w-8 shrink-0 object-contain"
              />
              <span class="text-[14px] font-semibold tracking-tight text-[var(--text-primary)]">
                DocVault
              </span>
            </a>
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
