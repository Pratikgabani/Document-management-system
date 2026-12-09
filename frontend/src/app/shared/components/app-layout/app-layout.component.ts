import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideFiles,
  LucideFileText,
  LucideFolder,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMenu,
  LucideSearch,
  LucideShield,
  LucideUpload,
  LucideUser,
  LucideUsers,
  LucideX,
} from '@lucide/angular';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    FormsModule,
    ThemeToggleComponent,
    LucideFileText,
    LucideLayoutDashboard,
    LucideFiles,
    LucideUpload,
    LucideFolder,
    LucideUsers,
    LucideSearch,
    LucideLogOut,
    LucideMenu,
    LucideX,
    LucideShield,
    LucideUser,
  ],
  template: `
    <div class="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      <!-- Mobile backdrop -->
      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 z-30 bg-slate-900/40 dark:bg-black/65 lg:hidden"
          (click)="mobileMenuOpen.set(false)"
        ></div>
      }

      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-40 flex h-dvh w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[transform,background-color,border-color] duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
        [class.-translate-x-full]="!mobileMenuOpen()"
        [class.translate-x-0]="mobileMenuOpen()"
      >
        <div class="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5">
          <a routerLink="/dashboard" class="flex items-center gap-2.5">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <svg lucideFileText [size]="18"></svg>
            </div>
            <div>
              <span class="block text-base font-bold tracking-tight text-[var(--text-primary)]">DocVault</span>
              <span class="block text-[11px] font-medium text-[var(--text-muted)]">Document Cloud</span>
            </div>
          </a>
          <button
            type="button"
            (click)="mobileMenuOpen.set(false)"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] lg:hidden"
            aria-label="Close sidebar"
          >
            <svg lucideX [size]="18"></svg>
          </button>
        </div>

        <nav class="flex-1 min-h-0 space-y-1 overflow-y-auto px-3 py-4">
          <p class="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </p>

          <a
            routerLink="/dashboard"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold dark:bg-blue-500/15 dark:text-blue-400"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <svg lucideLayoutDashboard [size]="18"></svg>
            <span>Dashboard</span>
          </a>

          <a
            routerLink="/documents"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold dark:bg-blue-500/15 dark:text-blue-400"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <svg lucideFiles [size]="18"></svg>
            <span>All Documents</span>
          </a>

          <a
            routerLink="/upload"
            routerLinkActive="bg-blue-50 text-blue-700 font-semibold dark:bg-blue-500/15 dark:text-blue-400"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <svg lucideUpload [size]="18"></svg>
            <span>Upload Document</span>
          </a>

          @if (authService.isAdmin()) {
            <div class="pt-4">
              <p class="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Administration
              </p>

              <a
                routerLink="/categories"
                routerLinkActive="bg-blue-50 text-blue-700 font-semibold dark:bg-blue-500/15 dark:text-blue-400"
                (click)="mobileMenuOpen.set(false)"
                class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <svg lucideFolder [size]="18"></svg>
                <span>Categories</span>
              </a>

              <a
                routerLink="/users"
                routerLinkActive="bg-blue-50 text-blue-700 font-semibold dark:bg-blue-500/15 dark:text-blue-400"
                (click)="mobileMenuOpen.set(false)"
                class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <svg lucideUsers [size]="18"></svg>
                <span>User Management</span>
              </a>
            </div>
          }
        </nav>

        <!-- Theme Toggle & Authenticated User Card -->
        <div class="mt-auto shrink-0 border-t border-[var(--border-subtle)] p-4">
          <div class="mb-3">
            <app-theme-toggle variant="segmented" />
          </div>

          @if (authService.currentUser(); as user) {
            <div class="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                [class]="
                  user.role === 'admin'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                "
              >
                @if (user.role === 'admin') {
                  <svg lucideShield [size]="16"></svg>
                } @else {
                  <svg lucideUser [size]="16"></svg>
                }
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <p class="truncate text-sm font-semibold text-[var(--text-primary)]">{{ user.name }}</p>
                  <span
                    class="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                    [class]="
                      user.role === 'admin'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    "
                  >
                    {{ user.role }}
                  </span>
                </div>
                <p class="truncate text-xs text-[var(--text-muted)]">{{ user.email }}</p>
              </div>
            </div>

            <button
              type="button"
              (click)="onLogout()"
              class="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <svg lucideLogOut [size]="15"></svg>
              <span>Sign Out</span>
            </button>
          }
        </div>
      </aside>

      <!-- Main Column -->
      <div class="flex min-w-0 flex-1 flex-col">
        <!-- Top Navigation -->
        <header class="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-white/95 dark:bg-[#111827]/95 px-4 backdrop-blur-xs sm:px-6">
          <div class="flex items-center gap-3 min-w-0">
            <button
              type="button"
              (click)="mobileMenuOpen.set(true)"
              class="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] lg:hidden"
              aria-label="Open menu"
            >
              <svg lucideMenu [size]="20"></svg>
            </button>
            <h1 class="truncate text-lg font-semibold text-[var(--text-primary)]">{{ pageTitle() }}</h1>
          </div>

          <div class="flex items-center gap-3">
            <form (submit)="onQuickSearch($event)" class="relative hidden md:block">
              <svg
                lucideSearch
                [size]="16"
                class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
              ></svg>
              <input
                type="search"
                [(ngModel)]="quickSearchTerm"
                name="quickSearch"
                placeholder="Search documents..."
                class="w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 lg:w-72"
              />
            </form>

            <a
              routerLink="/upload"
              class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <svg lucideUpload [size]="16"></svg>
              <span class="hidden sm:inline">Upload Document</span>
              <span class="sm:hidden">Upload</span>
            </a>
          </div>
        </header>

        <!-- Page Content -->
        <main class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppLayoutComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly mobileMenuOpen = signal(false);
  readonly currentPath = signal(this.router.url);
  quickSearchTerm = '';

  readonly pageTitle = computed(() => {
    const path = this.currentPath().split('?')[0];
    if (path.startsWith('/dashboard') || path === '/') return 'Dashboard';
    if (path.startsWith('/documents')) return 'All Documents';
    if (path.startsWith('/upload')) return 'Upload Document';
    if (path.startsWith('/categories')) return 'Category Management';
    if (path.startsWith('/users')) return 'User Management';
    return 'Page Not Found';
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentPath.set(event.urlAfterRedirects);
      });
  }

  onQuickSearch(event: Event): void {
    event.preventDefault();
    const term = this.quickSearchTerm.trim();
    this.router.navigate(['/documents'], {
      queryParams: term ? { search: term } : {},
    });
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      complete: () => {
        this.toast.info('You have been signed out.');
      },
    });
  }
}
