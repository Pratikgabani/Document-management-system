import { Component, OnInit, inject, signal } from '@angular/core';
import { LucideRefreshCw, LucideShield, LucideUser, LucideUsers } from '@lucide/angular';
import { User, UserRole } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { extractApiErrorMessage, formatDate } from '../../shared/utils/formatters';

interface PendingUserAction {
  user: User;
  type: 'role' | 'status';
  nextRole?: UserRole;
  nextActive?: boolean;
}

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [ConfirmDialogComponent, LucideUsers, LucideShield, LucideUser, LucideRefreshCw],
  template: `
    <div class="space-y-5">
      <div class="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 class="text-lg font-semibold text-slate-900">User Management</h2>
        <p class="mt-0.5 text-sm text-slate-500">
          Manage user roles and account status. Regular users can upload documents and delete only their own files; administrators have full access.
        </p>
      </div>

      @if (loading()) {
        <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          @for (row of [1, 2, 3]; track row) {
            <div class="h-14 animate-pulse rounded-xl bg-slate-100"></div>
          }
        </div>
      } @else if (error()) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-10 text-center">
          <p class="text-sm font-semibold text-rose-700">{{ error() }}</p>
          <button
            type="button"
            (click)="loadUsers()"
            class="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <svg lucideRefreshCw [size]="15"></svg>
            Retry
          </button>
        </div>
      } @else if (users().length === 0) {
        <div class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <svg lucideUsers [size]="24"></svg>
          </div>
          <p class="mt-3 text-sm font-medium text-slate-900">No users found</p>
        </div>
      } @else {
        <!-- Desktop Table -->
        <div class="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-5 py-3.5">User</th>
                  <th class="px-4 py-3.5">Role</th>
                  <th class="px-4 py-3.5">Status</th>
                  <th class="px-4 py-3.5">Documents</th>
                  <th class="px-4 py-3.5">Joined</th>
                  <th class="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (user of users(); track user._id) {
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-5 py-3.5">
                      <div class="flex items-center gap-3">
                        <div
                          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                          [class.bg-blue-600]="user.role === 'admin'"
                          [class.text-white]="user.role === 'admin'"
                          [class.bg-slate-200]="user.role !== 'admin'"
                          [class.text-slate-700]="user.role !== 'admin'"
                        >
                          @if (user.role === 'admin') {
                            <svg lucideShield [size]="14"></svg>
                          } @else {
                            <svg lucideUser [size]="14"></svg>
                          }
                        </div>
                        <div>
                          <p class="font-semibold text-slate-900">
                            {{ user.name }}
                            @if (isSelf(user)) {
                              <span class="ml-1 text-xs font-normal text-blue-600">(You)</span>
                            }
                          </p>
                          <p class="text-xs text-slate-500">{{ user.email }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="px-4 py-3.5">
                      <span
                        class="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold uppercase"
                        [class.bg-blue-50]="user.role === 'admin'"
                        [class.text-blue-700]="user.role === 'admin'"
                        [class.bg-slate-100]="user.role !== 'admin'"
                        [class.text-slate-700]="user.role !== 'admin'"
                      >
                        {{ user.role }}
                      </span>
                    </td>
                    <td class="px-4 py-3.5">
                      <span
                        class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                        [class.bg-emerald-50]="user.isActive"
                        [class.text-emerald-700]="user.isActive"
                        [class.bg-rose-50]="!user.isActive"
                        [class.text-rose-700]="!user.isActive"
                      >
                        {{ user.isActive ? 'Active' : 'Deactivated' }}
                      </span>
                    </td>
                    <td class="px-4 py-3.5 text-slate-600">{{ user.documentCount ?? 0 }}</td>
                    <td class="px-4 py-3.5 text-slate-600">
                      {{ formatDate(user.createdAt || '') }}
                    </td>
                    <td class="px-5 py-3.5 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-2">
                        <button
                          type="button"
                          [disabled]="isSelf(user)"
                          (click)="promptRoleToggle(user)"
                          class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {{ user.role === 'admin' ? 'Make User' : 'Make Admin' }}
                        </button>
                        <button
                          type="button"
                          [disabled]="isSelf(user)"
                          (click)="promptStatusToggle(user)"
                          class="rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45"
                          [class.border-rose-200]="user.isActive"
                          [class.text-rose-700]="user.isActive"
                          [class.hover:bg-rose-50]="user.isActive"
                          [class.border-emerald-200]="!user.isActive"
                          [class.text-emerald-700]="!user.isActive"
                          [class.hover:bg-emerald-50]="!user.isActive"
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
            <div class="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="text-sm font-semibold text-slate-900">
                    {{ user.name }}
                    @if (isSelf(user)) {
                      <span class="text-xs font-normal text-blue-600">(You)</span>
                    }
                  </p>
                  <p class="text-xs text-slate-500">{{ user.email }}</p>
                </div>
                <span
                  class="rounded-full px-2.5 py-0.5 text-xs font-medium"
                  [class.bg-emerald-50]="user.isActive"
                  [class.text-emerald-700]="user.isActive"
                  [class.bg-rose-50]="!user.isActive"
                  [class.text-rose-700]="!user.isActive"
                >
                  {{ user.isActive ? 'Active' : 'Deactivated' }}
                </span>
              </div>

              <div class="flex items-center justify-between text-xs text-slate-600">
                <span>Role: <strong class="uppercase">{{ user.role }}</strong></span>
                <span>Documents: <strong>{{ user.documentCount ?? 0 }}</strong></span>
              </div>

              @if (!isSelf(user)) {
                <div class="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    (click)="promptRoleToggle(user)"
                    class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {{ user.role === 'admin' ? 'Make User' : 'Make Admin' }}
                  </button>
                  <button
                    type="button"
                    (click)="promptStatusToggle(user)"
                    class="rounded-lg border px-3 py-1.5 text-xs font-medium"
                    [class.border-rose-200]="user.isActive"
                    [class.text-rose-700]="user.isActive"
                    [class.border-emerald-200]="!user.isActive"
                    [class.text-emerald-700]="!user.isActive"
                  >
                    {{ user.isActive ? 'Deactivate' : 'Activate' }}
                  </button>
                </div>
              }
            </div>
          }
        </div>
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
export class UsersPageComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly pendingAction = signal<PendingUserAction | null>(null);
  readonly updating = signal(false);

  readonly formatDate = formatDate;

  ngOnInit(): void {
    this.loadUsers();
  }

  isSelf(user: User): boolean {
    return this.authService.currentUser()?._id === user._id;
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService.getUsers().subscribe({
      next: (list) => {
        this.users.set(list);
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

    const payload =
      action.type === 'role'
        ? { role: action.nextRole }
        : { isActive: action.nextActive };

    this.updating.set(true);
    this.userService.updateUser(action.user._id, payload).subscribe({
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
