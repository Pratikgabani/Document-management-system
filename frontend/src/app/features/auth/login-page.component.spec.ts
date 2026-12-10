import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { THEME_STORAGE_KEY } from '../../core/services/theme.service';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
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

  it('validates required email and password before submitting', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    cmp.onSubmit();
    fixture.detectChanges();

    expect(cmp.form.invalid).toBe(true);
    httpMock.expectNone(`${environment.apiBaseUrl}/auth/login`);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Please enter a valid email address.'
    );
  });

  it('displays API error message on failed login and navigates to /dashboard on success', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    cmp.form.setValue({ email: 'user@example.com', password: 'WrongPassword' });
    cmp.onSubmit();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: false, message: 'Invalid email or password' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(cmp.errorMessage()).toBe('Invalid email or password');

    cmp.form.setValue({ email: 'user@example.com', password: 'CorrectPassword123' });
    cmp.onSubmit();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      success: true,
      data: {
        user: { _id: 'u1', name: 'Test User', email: 'user@example.com', role: 'user', isActive: true },
      },
    });

    expect(navSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('allows switching between Light and Dark mode on the login page', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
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
