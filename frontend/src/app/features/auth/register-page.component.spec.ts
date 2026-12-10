import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { THEME_STORAGE_KEY } from '../../core/services/theme.service';
import { RegisterPageComponent } from './register-page.component';

describe('RegisterPageComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('rejects short password (< 8 chars) and handles duplicate email error', () => {
    const fixture = TestBed.createComponent(RegisterPageComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    cmp.form.setValue({ name: 'Jane', email: 'jane@example.com', password: 'short' });
    cmp.onSubmit();
    fixture.detectChanges();

    expect(cmp.form.invalid).toBe(true);
    httpMock.expectNone(`${environment.apiBaseUrl}/auth/register`);

    cmp.form.setValue({ name: 'Jane Doe', email: 'jane@example.com', password: 'Password123' });
    cmp.onSubmit();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/register`)
      .flush(
        { success: false, message: 'An account with this email already exists' },
        { status: 409, statusText: 'Conflict' }
      );
    fixture.detectChanges();

    expect(cmp.errorMessage()).toBe('An account with this email already exists');
  });

  it('registers valid user and redirects to /dashboard', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RegisterPageComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    cmp.form.setValue({ name: 'Jane Doe', email: 'jane@example.com', password: 'Password123' });
    cmp.onSubmit();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(req.request.body).toEqual({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123',
    });
    req.flush({
      success: true,
      data: {
        user: { _id: 'u1', name: 'Jane Doe', email: 'jane@example.com', role: 'user', isActive: true },
      },
    });

    expect(navSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('allows switching between Light and Dark mode on the registration page', () => {
    const fixture = TestBed.createComponent(RegisterPageComponent);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const darkBtn = root.querySelector('button[aria-label="Switch to Dark mode"]') as HTMLButtonElement | null;
    const lightBtn = root.querySelector('button[aria-label="Switch to Light mode"]') as HTMLButtonElement | null;

    expect(darkBtn).toBeTruthy();
    expect(lightBtn).toBeTruthy();

    darkBtn?.click();
    fixture.detectChanges();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    lightBtn?.click();
    fixture.detectChanges();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    const homeLogoLink = root.querySelector('a[href="/"]') as HTMLAnchorElement | null;
    const logoImg = homeLogoLink?.querySelector('img[src="/docvault-logo.svg"]');
    expect(logoImg).not.toBeNull();
    expect(logoImg?.className).toContain('object-contain');
  });
});
