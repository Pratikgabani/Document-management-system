import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideCircleExclamationPoint,
  LucideEye,
  LucideEyeOff,
  LucideLock,
  LucideMail,
  LucideShieldCheck,
} from '@lucide/angular';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';
import { extractApiErrorMessage } from '../../shared/utils/formatters';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ThemeToggleComponent,
    LucideMail,
    LucideLock,
    LucideEye,
    LucideEyeOff,
    LucideCircleExclamationPoint,
    LucideShieldCheck,
  ],
  template: `
    <div class="dms-auth-backdrop relative flex min-h-screen flex-col justify-center bg-[var(--bg-app)] px-4 py-12 sm:px-6 lg:px-8">
      <div class="fixed top-4 right-4 z-10 sm:top-6 sm:right-6">
        <app-theme-toggle variant="compact" />
      </div>

      <div class="dms-page-enter mx-auto w-full max-w-[420px]">
        <div class="mb-7 flex flex-col items-center text-center">
          <a
            routerLink="/"
            aria-label="Go to DocVault homepage"
            class="inline-flex items-center justify-center rounded-xl transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <img src="/docvault-logo.svg" alt="DocVault logo" class="h-12 w-12 object-contain" />
          </a>
          <h1 class="mt-4 text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Sign in to DocVault
          </h1>
          <p class="mt-1 text-[13px] text-[var(--text-muted)]">
            Access your cloud document workspace
          </p>
        </div>

        <div class="dms-surface-card rounded-xl p-6 sm:p-7">
          @if (errorMessage()) {
            <div class="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
              <svg lucideCircleExclamationPoint [size]="17" class="mt-0.5 shrink-0"></svg>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
            <div>
              <label for="email" class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Email address
              </label>
              <div class="relative mt-1.5">
                <svg
                  lucideMail
                  [size]="15"
                  class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
                ></svg>
                <input
                  id="email"
                  type="email"
                  formControlName="email"
                  autocomplete="email"
                  placeholder="name@company.com"
                  class="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] pr-3.5 pl-9.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  Please enter a valid email address.
                </p>
              }
            </div>

            <div>
              <label for="password" class="block text-[13px] font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <div class="relative mt-1.5">
                <svg
                  lucideLock
                  [size]="15"
                  class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
                ></svg>
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="current-password"
                  placeholder="Enter your password"
                  class="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] pr-10 pl-9.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  class="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Toggle password visibility"
                >
                  @if (showPassword()) {
                    <svg lucideEyeOff [size]="15"></svg>
                  } @else {
                    <svg lucideEye [size]="15"></svg>
                  }
                </button>
              </div>
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="mt-1 text-xs text-rose-600 dark:text-rose-400">Password is required.</p>
              }
            </div>

            <button
              type="submit"
              [disabled]="submitting()"
              class="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-[13.5px] font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              @if (submitting()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                <span>Signing in...</span>
              } @else {
                <span>Sign In</span>
              }
            </button>
          </form>

          <p class="mt-5 border-t border-[var(--border-subtle)] pt-4 text-center text-[13px] text-[var(--text-muted)]">
            Don't have an account?
            <a routerLink="/register" class="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
              Create one
            </a>
          </p>
        </div>

        <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)]">
          <svg lucideShieldCheck [size]="13" class="text-blue-600 dark:text-blue-400"></svg>
          <span>Secured with encrypted HttpOnly session cookies</span>
        </p>
      </div>
    </div>
  `,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (user) => {
        this.submitting.set(false);
        this.toast.success(`Welcome back, ${user.name}!`);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Unable to sign in. Please try again.'));
      },
    });
  }
}
