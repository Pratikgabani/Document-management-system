import { Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideActivity,
  LucideChevronRight,
  LucideFiles,
  LucideFolder,
  LucideFolderOpen,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMenu,
  LucideSearch,
  LucideShieldCheck,
  LucideUpload,
  LucideUsers,
  LucideX,
} from '@lucide/angular';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { getInitials } from '../../utils/formatters';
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
    LucideLayoutDashboard,
    LucideFiles,
    LucideFolderOpen,
    LucideUpload,
    LucideFolder,
    LucideUsers,
    LucideSearch,
    LucideLogOut,
    LucideMenu,
    LucideX,
    LucideChevronRight,
    LucideShieldCheck,
    LucideActivity,
  ],
  template: `
    <div class="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      <!-- Mobile backdrop -->
      @if (mobileMenuOpen()) {
        <div
          class="dms-modal-backdrop fixed inset-0 z-30 bg-slate-900/45 dark:bg-black/65 backdrop-blur-[1px] lg:hidden"
          (click)="mobileMenuOpen.set(false)"
        ></div>
      }

      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-40 flex h-dvh w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[transform,background-color,border-color] duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
        [class.-translate-x-full]="!mobileMenuOpen()"
        [class.translate-x-0]="mobileMenuOpen()"
      >
        <!-- Brand Header -->
        <div class="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <a routerLink="/dashboard" class="flex items-center gap-2.5 group focus-visible:outline-none">
            <img
              src="/docvault-logo.svg"
              alt="DocVault logo"
              class="h-9 w-9 shrink-0 object-contain transition-transform duration-150 group-hover:scale-[1.03]"
            />
            <div class="leading-tight">
              <span class="block text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                DocVault
              </span>
              <span class="block text-[11px] font-medium text-[var(--text-muted)]">
                Cloud Workspace
              </span>
            </div>
          </a>
          <button
            type="button"
            (click)="mobileMenuOpen.set(false)"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
            aria-label="Close sidebar"
          >
            <svg lucideX [size]="17"></svg>
          </button>
        </div>

        <!-- Scrollable Workspace Navigation -->
        <nav aria-label="Primary navigation" class="flex-1 min-h-0 space-y-1 overflow-y-auto px-3 py-4">
          <p class="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </p>

          <a
            routerLink="/dashboard"
            routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg lucideLayoutDashboard [size]="16"></svg>
            <span>Dashboard</span>
          </a>

          <a
            routerLink="/documents"
            routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg lucideFiles [size]="16"></svg>
            <span>All Documents</span>
          </a>

          <a
            routerLink="/my-documents"
            routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg lucideFolderOpen [size]="16"></svg>
            <span>My Documents</span>
          </a>

          <a
            routerLink="/upload"
            routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
            (click)="mobileMenuOpen.set(false)"
            class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg lucideUpload [size]="16"></svg>
            <span>Upload Document</span>
          </a>

          @if (authService.isAdmin()) {
            <div class="pt-4">
              <p class="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Administration
              </p>

              <a
                routerLink="/categories"
                routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
                (click)="mobileMenuOpen.set(false)"
                class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <svg lucideFolder [size]="16"></svg>
                <span>Categories</span>
              </a>

              <a
                routerLink="/users"
                routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
                (click)="mobileMenuOpen.set(false)"
                class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <svg lucideUsers [size]="16"></svg>
                <span>User Management</span>
              </a>

              <a
                routerLink="/activity-logs"
                routerLinkActive="bg-blue-50/90 text-blue-700 font-semibold ring-1 ring-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25"
                (click)="mobileMenuOpen.set(false)"
                class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <svg lucideActivity [size]="16"></svg>
                <span>Activity Logs</span>
              </a>
            </div>
          }
        </nav>

        <!-- Anchored Sidebar Footer: Theme Toggle + User Card + Sign Out -->
        <div class="mt-auto shrink-0 border-t border-[var(--border-subtle)] p-3.5">
          <div class="mb-3">
            <app-theme-toggle variant="segmented" />
          </div>

          @if (authService.currentUser(); as user) {
            <div class="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tracking-tight"
                [class]="
                  user.role === 'admin'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                "
              >
                {{ getInitials(user.name) }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <p class="truncate text-[13px] font-semibold text-[var(--text-primary)]">{{ user.name }}</p>
                  <span
                    class="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                    [class]="
                      user.role === 'admin'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    "
                  >
                    @if (user.role === 'admin') {
                      <svg lucideShieldCheck [size]="10"></svg>
                    }
                    {{ user.role }}
                  </span>
                </div>
                <p class="truncate text-[11px] text-[var(--text-muted)]">{{ user.email }}</p>
              </div>
            </div>

            <button
              type="button"
              (click)="onLogout()"
              class="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg lucideLogOut [size]="14"></svg>
              <span>Sign Out</span>
            </button>
          }
        </div>
      </aside>

      <!-- Main Column -->
      <div class="flex min-w-0 flex-1 flex-col">
        <!-- Sticky Application Header -->
        <header class="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-white/95 dark:bg-[#111827]/95 px-4 backdrop-blur-md sm:px-6">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              (click)="mobileMenuOpen.set(true)"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
              aria-label="Open menu"
            >
              <svg lucideMenu [size]="19"></svg>
            </button>

            <a
              routerLink="/dashboard"
              class="flex shrink-0 items-center lg:hidden"
              aria-label="DocVault Dashboard"
            >
              <img
                src="/docvault-logo.svg"
                alt="DocVault logo"
                class="h-8 w-8 object-contain"
              />
            </a>

            <nav aria-label="Breadcrumb" class="flex items-center gap-1.5 min-w-0 text-sm">
              <a
                routerLink="/dashboard"
                class="hidden sm:inline font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                {{ sectionLabel() }}
              </a>
              <svg
                lucideChevronRight
                [size]="14"
                class="hidden sm:block shrink-0 text-[var(--text-muted)]"
              ></svg>
              <h1 class="truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                {{ pageTitle() }}
              </h1>
            </nav>
          </div>

          <div class="flex items-center gap-2.5">
            <form (submit)="onQuickSearch($event)" class="relative hidden md:block">
              <svg
                lucideSearch
                [size]="15"
                class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
              ></svg>
              <input
                #quickSearchInput
                type="search"
                [(ngModel)]="quickSearchTerm"
                name="quickSearch"
                placeholder="Search documents..."
                aria-label="Quick search documents"
                class="h-9 w-56 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pr-9 pl-8.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 lg:w-72"
              />
              <kbd
                class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]"
              >
                /
              </kbd>
            </form>

            @if (isUploadRoute()) {
              <a
                routerLink="/documents"
                class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <svg lucideFiles [size]="15"></svg>
                <span class="hidden sm:inline">All Documents</span>
                <span class="sm:hidden">Documents</span>
              </a>
            } @else {
              <a
                routerLink="/upload"
                class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
              >
                <svg lucideUpload [size]="15"></svg>
                <span class="hidden sm:inline">Upload Document</span>
                <span class="sm:hidden">Upload</span>
              </a>
            }
          </div>
        </header>

        <!-- Page Content -->
        <main class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:px-8">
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

  @ViewChild('quickSearchInput') private quickSearchInput?: ElementRef<HTMLInputElement>;

  readonly mobileMenuOpen = signal(false);
  readonly currentPath = signal(this.router.url);
  quickSearchTerm = '';

  readonly getInitials = getInitials;

  readonly isUploadRoute = computed(() =>
    this.currentPath().split('?')[0].startsWith('/upload')
  );

  readonly sectionLabel = computed(() => {
    const path = this.currentPath().split('?')[0];
    if (
      path.startsWith('/categories') ||
      path.startsWith('/users') ||
      path.startsWith('/activity-logs')
    ) {
      return 'Administration';
    }
    return 'Workspace';
  });

  readonly pageTitle = computed(() => {
    const path = this.currentPath().split('?')[0];
    if (path.startsWith('/dashboard') || path === '/') return 'Dashboard';
    if (path.startsWith('/documents')) return 'All Documents';
    if (path.startsWith('/my-documents')) return 'My Documents';
    if (path.startsWith('/upload')) return 'Upload Document';
    if (path.startsWith('/categories')) return 'Category Management';
    if (path.startsWith('/users')) return 'User Management';
    if (path.startsWith('/activity-logs')) return 'Activity Logs';
    return 'Page Not Found';
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentPath.set(event.urlAfterRedirects);
      });
  }

  @HostListener('document:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent): void {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (this.quickSearchInput?.nativeElement) {
      event.preventDefault();
      this.quickSearchInput.nativeElement.focus();
    }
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
