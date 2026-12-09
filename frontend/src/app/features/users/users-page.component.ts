import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideChevronLeft,
  LucideChevronRight,
  LucideRefreshCw,
  LucideSearch,
  LucideShieldCheck,
  LucideUser,
  LucideUsers,
  LucideX,
} from '@lucide/angular';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { PaginationMeta } from '../../core/models/api.model';
import { User, UserRole } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import {
  extractApiErrorMessage,
  formatDate,
  getInitials,
} from '../../shared/utils/formatters';

interface PendingUserAction {
  user: User;
  type: 'role' | 'status';
  nextRole?: UserRole;
  nextActive?: boolean;
}

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [
    FormsModule,
    ConfirmDialogComponent,
    LucideUsers,
    LucideShieldCheck,
    LucideUser,
    LucideRefreshCw,
    LucideSearch,
    LucideChevronLeft,
    LucideChevronRight,
    LucideX,
  ],
  template: `
    <div class="dms-page-enter space-y-5">
      <!-- Page Header -->
      <div class="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              User Management
            </h2>
            @if (pagination(); as pageMeta) {
              <span class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                {{ pageMeta.totalRecords }} {{ pageMeta.totalRecords === 1 ? 'account' : 'accounts' }}
              </span>
            }
          </div>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Manage user roles and account status. Regular users can only delete documents they own.
          </p>
        </div>

        <button
          type="button"
          (click)="loadUsers()"
          [disabled]="loading()"
          class="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50 sm:self-auto"
          aria-label="Refresh user list"
        >
          <svg lucideRefreshCw [size]="14" [class.animate-spin]="loading()"></svg>
          <span>Refresh</span>
        </button>
      </div>

      <!-- Filter Toolbar -->
      <div class="dms-surface-card rounded-xl p-3.5">
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div class="relative sm:col-span-6">
            <svg
              lucideSearch
              [size]="15"
              class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
            ></svg>
            <input
              type="search"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search users by name or email..."
              aria-label="Search users"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pr-8 pl-9 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            @if (searchTerm()) {
              <button
                type="button"
                (click)="clearSearch()"
                class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                aria-label="Clear search"
              >
                <svg lucideX [size]="14"></svg>
              </button>
            }
          </div>

          <div class="sm:col-span-3">
            <select
              [ngModel]="roleFilter()"
              (ngModelChange)="onRoleFilterChange($event)"
              aria-label="Filter by role"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>

          <div class="sm:col-span-3">
            <select
              [ngModel]="statusFilter()"
              (ngModelChange)="onStatusFilterChange($event)"
              aria-label="Filter by status"
              class="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-[13px] text-[var(--text-primary)] focus:border-blue-500 focus:bg-[var(--bg-input)] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Deactivated Only</option>
            </select>
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="dms-surface-card space-y-2.5 rounded-xl p-4">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] p-3">
              <div class="h-8 w-8 animate-pulse rounded-lg bg-[var(--bg-subtle)]"></div>
              <div class="flex-1 space-y-1.5">
                <div class="h-3.5 w-36 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
                <div class="h-3 w-48 animate-pulse rounded bg-[var(--bg-subtle)]"></div>
              </div>
            </div>
          }
        </div>
      } @else if (error()) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl border-rose-200 dark:border-rose-800/70 p-10 text-center">
          <p class="text-sm font-semibold text-rose-700 dark:text-rose-400">{{ error() }}</p>
          <button
            type="button"
            (click)="loadUsers()"
            class="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 text-[13px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500"
          >
            <svg lucideRefreshCw [size]="14"></svg>
            Retry
          </button>
        </div>
      } @else if (users().length === 0) {
        <div class="dms-surface-card flex flex-col items-center justify-center rounded-xl p-12 text-center">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
            <svg lucideUsers [size]="22"></svg>
          </div>
          <p class="mt-3 text-sm font-semibold text-[var(--text-primary)]">No matching users found</p>
          <p class="mt-1 text-xs text-[var(--text-muted)]">Adjust your search or role filters to view accounts.</p>
        </div>
      } @else {
        <!-- Desktop Table -->
        <div class="dms-surface-card hidden overflow-hidden rounded-xl md:block">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-[13.5px]">
              <thead class="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th class="px-5 py-3">User</th>
                  <th class="px-4 py-3">Role</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3">Documents</th>
                  <th class="px-4 py-3">Registered</th>
                  <th class="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                @for (user of users(); track user._id) {
                  <tr class="transition-colors hover:bg-[var(--bg-hover)]">
                    <td class="px-5 py-3">
                      <div class="flex items-center gap-3">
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
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <p class="truncate font-semibold text-[var(--text-primary)]">{{ user.name }}</p>
                            @if (isSelf(user)) {
                              <span class="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                                You
                              </span>
                            }
                          </div>
                          <p class="truncate text-xs text-[var(--text-muted)]">{{ user.email }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide"
                        [class]="
                          user.role === 'admin'
                            ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/70 dark:bg-blue-500/20 dark:text-blue-300'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        "
                      >
                        @if (user.role === 'admin') {
                          <svg lucideShieldCheck [size]="12"></svg>
                        } @else {
                          <svg lucideUser [size]="12"></svg>
                        }
                        {{ user.role }}
                      </span>
                    </td>
                    <td class="px-4 py-3">
                      <span
                        class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
                        [class]="
                          user.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        "
                      >
                        <span
                          class="h-1.5 w-1.5 rounded-full"
                          [class]="user.isActive ? 'bg-emerald-500' : 'bg-rose-500'"
                        ></span>
                        {{ user.isActive ? 'Active' : 'Deactivated' }}
                      </span>
                    </td>
                    <td class="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                      {{ user.documentCount ?? 0 }}
                    </td>
                    <td class="px-4 py-3 whitespace-nowrap text-xs tabular-nums text-[var(--text-secondary)]">
                      {{ formatDate(user.createdAt || '') }}
                    </td>
                    <td class="px-5 py-3 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          [disabled]="isSelf(user)"
                          (click)="promptRoleToggle(user)"
                          [title]="isSelf(user) ? 'You cannot change your own role' : 'Change role'"
                          class="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {{ user.role === 'admin' ? 'Make User' : 'Make Admin' }}
                        </button>
                        <button
                          type="button"
                          [disabled]="isSelf(user)"
                          (click)="promptStatusToggle(user)"
                          [title]="isSelf(user) ? 'You cannot deactivate yourself' : 'Toggle account status'"
                          class="h-8 rounded-lg border px-2.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45"
                          [class]="
                            user.isActive
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/70 dark:text-emerald-400 dark:hover:bg-emerald-950/50'
                          "
                        >
                          {{ user.isActive ? 'Deactivate' : 'Activate' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Mobile Cards -->
        <div class="space-y-3 md:hidden">
          @for (user of users(); track user._id) {
            <div class="dms-surface-card space-y-3 rounded-xl p-4">
              <div class="flex items-start justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2.5">
                  <div
                    class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold"
                    [class]="
                      user.role === 'admin'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                    "
                  >
                    {{ getInitials(user.name) }}
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {{ user.name }}
                      @if (isSelf(user)) {
                        <span class="text-xs font-normal text-blue-600 dark:text-blue-400">(You)</span>
                      }
                    </p>
                    <p class="truncate text-xs text-[var(--text-muted)]">{{ user.email }}</p>
                  </div>
                </div>
                <span
                  class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  [class]="
                    user.isActive
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  "
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    [class]="user.isActive ? 'bg-emerald-500' : 'bg-rose-500'"
                  ></span>
                  {{ user.isActive ? 'Active' : 'Deactivated' }}
                </span>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span>Role: <strong class="uppercase">{{ user.role }}</strong></span>
                <span class="tabular-nums">Docs: <strong>{{ user.documentCount ?? 0 }}</strong></span>
                <span class="tabular-nums">Joined: <strong>{{ formatDate(user.createdAt || '') }}</strong></span>
              </div>

              @if (!isSelf(user)) {
                <div class="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    (click)="promptRoleToggle(user)"
                    class="h-8 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  >
                    {{ user.role === 'admin' ? 'Make User' : 'Make Admin' }}
                  </button>
                  <button
                    type="button"
                    (click)="promptStatusToggle(user)"
                    class="h-8 rounded-lg border px-3 text-xs font-medium"
                    [class]="
                      user.isActive
                        ? 'border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50'
                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/70 dark:text-emerald-400 dark:hover:bg-emerald-950/50'
                    "
                  >
                    {{ user.isActive ? 'Deactivate' : 'Activate' }}
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (pagination(); as pageMeta) {
          <div class="dms-surface-card flex flex-col items-center justify-between gap-3 rounded-xl px-4 py-3 sm:flex-row">
            <p class="text-xs tabular-nums text-[var(--text-muted)]">
              Page <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.currentPage }}</span>
              of <span class="font-semibold text-[var(--text-primary)]">{{ pageMeta.totalPages }}</span>
              ({{ pageMeta.totalRecords }} total {{ pageMeta.totalRecords === 1 ? 'user' : 'users' }})
            </p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                [disabled]="!pageMeta.hasPrevPage"
                (click)="goToPage(pageMeta.currentPage - 1)"
                class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <svg lucideChevronLeft [size]="14"></svg>
                Previous
              </button>
              <button
                type="button"
                [disabled]="!pageMeta.hasNextPage"
                (click)="goToPage(pageMeta.currentPage + 1)"
                class="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
                <svg lucideChevronRight [size]="14"></svg>
              </button>
            </div>
          </div>
        }
      }
    </div>

    <app-confirm-dialog
      [open]="!!pendingAction()"
      [title]="dialogTitle()"
      [message]="dialogMessage()"
      [confirmLabel]="dialogConfirmLabel()"
      [variant]="pendingAction()?.nextActive === false ? 'danger' : 'primary'"
      [busy]="updating()"
      (confirmed)="confirmAction()"
      (cancelled)="pendingAction.set(null)"
    />
  `,
})
export class UsersPageComponent implements OnInit, OnDestroy {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  private readonly searchInput$ = new Subject<string>();
  private searchSub?: Subscription;

  readonly users = signal<User[]>([]);
  readonly pagination = signal<PaginationMeta | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly pendingAction = signal<PendingUserAction | null>(null);
  readonly updating = signal(false);

  readonly searchTerm = signal('');
  readonly roleFilter = signal<UserRole | ''>('');
  readonly statusFilter = signal<'true' | 'false' | ''>('');
  readonly currentPage = signal(1);

  readonly formatDate = formatDate;
  readonly getInitials = getInitials;

  ngOnInit(): void {
    this.searchSub = this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.currentPage.set(1);
        this.loadUsers();
      });

    this.loadUsers();
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }

  isSelf(user: User): boolean {
    return this.authService.currentUser()?._id === user._id;
  }

  onSearchChange(value: string): void {
    this.searchInput$.next(value);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.currentPage.set(1);
    this.loadUsers();
  }

  onRoleFilterChange(value: UserRole | ''): void {
    this.roleFilter.set(value);
    this.currentPage.set(1);
    this.loadUsers();
  }

  onStatusFilterChange(value: 'true' | 'false' | ''): void {
    this.statusFilter.set(value);
    this.currentPage.set(1);
    this.loadUsers();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService
      .getUsers({
        search: this.searchTerm(),
        role: this.roleFilter(),
        isActive: this.statusFilter(),
        page: this.currentPage(),
        limit: 20,
      })
      .subscribe({
        next: (res) => {
          this.users.set(res.data);
          this.pagination.set(res.pagination);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(extractApiErrorMessage(err, 'Failed to load users.'));
        },
      });
  }

  promptRoleToggle(user: User): void {
    const nextRole: UserRole = user.role === 'admin' ? 'user' : 'admin';
    this.pendingAction.set({ user, type: 'role', nextRole });
  }

  promptStatusToggle(user: User): void {
    this.pendingAction.set({ user, type: 'status', nextActive: !user.isActive });
  }

  dialogTitle(): string {
    const action = this.pendingAction();
    if (!action) return '';
    if (action.type === 'role') return 'Change User Role';
    return action.nextActive ? 'Activate User Account' : 'Deactivate User Account';
  }

  dialogMessage(): string {
    const action = this.pendingAction();
    if (!action) return '';
    if (action.type === 'role') {
      return `Change role for "${action.user.name}" (${action.user.email}) to "${action.nextRole?.toUpperCase()}"?`;
    }
    return action.nextActive
      ? `Re-activate account for "${action.user.name}" so they can sign in again?`
      : `Deactivate account for "${action.user.name}"? They will be blocked from signing in or accessing APIs.`;
  }

  dialogConfirmLabel(): string {
    const action = this.pendingAction();
    if (!action) return 'Confirm';
    if (action.type === 'role') return 'Update Role';
    return action.nextActive ? 'Activate' : 'Deactivate';
  }

  confirmAction(): void {
    const action = this.pendingAction();
    if (!action) return;

    this.updating.set(true);
    const request$ =
      action.type === 'role'
        ? this.userService.updateUserRole(action.user._id, action.nextRole!)
        : this.userService.updateUserStatus(action.user._id, action.nextActive!);

    request$.subscribe({
      next: () => {
        this.updating.set(false);
        this.pendingAction.set(null);
        this.toast.success(`Updated "${action.user.name}" successfully.`);
        this.loadUsers();
      },
      error: (err) => {
        this.updating.set(false);
        this.pendingAction.set(null);
        this.toast.error(extractApiErrorMessage(err, 'Failed to update user.'));
      },
    });
  }
}
