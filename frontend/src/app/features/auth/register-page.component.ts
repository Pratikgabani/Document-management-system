import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideCircleExclamationPoint,
  LucideEye,
  LucideEyeOff,
  LucideFileText,
  LucideLock,
  LucideMail,
  LucideUser,
} from '@lucide/angular';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';
import { extractApiErrorMessage } from '../../shared/utils/formatters';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ThemeToggleComponent,
    LucideFileText,
    LucideUser,
    LucideMail,
    LucideLock,
    LucideEye,
    LucideEyeOff,
    LucideCircleExclamationPoint,
  ],
  template: `
    <div class="relative flex min-h-screen flex-col justify-center bg-[var(--bg-app)] px-4 py-12 sm:px-6 lg:px-8">
      <div class="fixed top-4 right-4 z-10 sm:top-6 sm:right-6">
        <app-theme-toggle variant="compact" />
      </div>

      <div class="mx-auto w-full max-w-md">
        <div class="mb-8 flex flex-col items-center text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <svg lucideFileText [size]="24"></svg>
          </div>
          <h1 class="mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)]">Create your account</h1>
          <p class="mt-1.5 text-sm text-[var(--text-muted)]">
            Register to upload, organize, and manage documents
          </p>
        </div>

        <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs sm:p-8">
          @if (errorMessage()) {
            <div class="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
              <svg lucideCircleExclamationPoint [size]="18" class="mt-0.5 shrink-0"></svg>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
            <div>
              <label for="name" class="block text-sm font-medium text-[var(--text-secondary)]">Full name</label>
              <div class="relative mt-1.5">
                <svg
                  lucideUser
                  [size]="16"
                  class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                ></svg>
                <input
                  id="name"
                  type="text"
                  formControlName="name"
                  autocomplete="name"
                  placeholder="Jane Doe"
                  class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Name must be at least 2 characters.</p>
              }
            </div>

            <div>
              <label for="email" class="block text-sm font-medium text-[var(--text-secondary)]">Email address</label>
              <div class="relative mt-1.5">
                <svg
                  lucideMail
                  [size]="16"
                  class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                ></svg>
                <input
                  id="email"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  placeholder="name@company.com"
                  class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Please enter a valid email address.</p>
              }
            </div>

            <div>
              <label for="password" class="block text-sm font-medium text-[var(--text-secondary)]">Password</label>
              <div class="relative mt-1.5">
                <svg
                  lucideLock
                  [size]="16"
                  class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                ></svg>
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="new-password"
                  placeholder="Minimum 8 characters"
                  class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2.5 pr-10 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  class="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Toggle password visibility"
                >
                  @if (showPassword()) {
                    <svg lucideEyeOff [size]="16"></svg>
                  } @else {
                    <svg lucideEye [size]="16"></svg>
                  }
                </button>
              </div>
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Password must be at least 8 characters long.</p>
              }
            </div>

            <button
              type="submit"
              [disabled]="submitting()"
              class="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              @if (submitting()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                <span>Creating account...</span>
              } @else {
                <span>Create Account</span>
              }
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-[var(--text-muted)]">
            Already have an account?
            <a routerLink="/login" class="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authService.register(this.form.getRawValue()).subscribe({
      next: (user) => {
        this.submitting.set(false);
        this.toast.success(`Account created for ${user.name}!`);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Registration failed. Please try again.'));
      },
    });
  }
}
