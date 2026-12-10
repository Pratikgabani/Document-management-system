import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { environment } from '../../../environments/environment';
import { THEME_STORAGE_KEY } from '../../core/services/theme.service';
import { LandingPageComponent } from './landing-page.component';

describe('LandingPageComponent', () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let location: Location;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingPageComponent],
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('renders the hero copy, logo, key features, CTAs, and footer without the dashboard preview or API calls', () => {
    const fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('DocVault');
    expect(text).toContain('Your Documents. Organized. Secure. Accessible.');
    expect(text).toContain(
      'Manage, organize, and access all your important documents from one centralized platform. Upload, store, preview, and manage your files with ease.'
    );
    expect(text).toContain('One place for everything you need to keep organized.');

    expect(text).not.toContain('Repository Overview');
    expect(text).not.toContain('docvault / dashboard');
    expect(el.querySelector('#product-preview')).toBeNull();
    expect(el.querySelector('a[href="#product-preview"]')).toBeNull();
    expect(el.querySelector('header nav a[href="#features"]')).toBeNull();
    const headerNav = el.querySelector('header nav');
    expect(headerNav?.textContent).not.toContain('Features');
    expect(headerNav?.children.length).toBe(2);
    expect(el.querySelector('section#features')).not.toBeNull();

    expect(text).toContain('Centralized Document Storage');
    expect(text).toContain('Easy Document Access');
    expect(text).toContain('Document Preview');
    expect(text).toContain('Secure Management');
    expect(text).toContain('© 2026 DocVault. All rights reserved.');

    expect(el.querySelector('img[src*="logo1"]')).toBeNull();
    const logos = Array.from(el.querySelectorAll('img[src="/docvault-logo.svg"]'));
    expect(logos.length).toBe(2);
    for (const logo of logos) {
      expect(logo.className).toContain('object-contain');
    }
    const navbarBrandLink = el.querySelector('header nav a[href="/"]') as HTMLAnchorElement | null;
    expect(navbarBrandLink).not.toBeNull();
    expect(navbarBrandLink?.querySelector('img[src="/docvault-logo.svg"]')).not.toBeNull();
    expect(navbarBrandLink?.textContent).toContain('DocVault');

    const loginLinks = Array.from(el.querySelectorAll('a[href="/login"]'));
    const registerLinks = Array.from(el.querySelectorAll('a[href="/register"]'));
    expect(loginLinks.length).toBeGreaterThanOrEqual(2);
    expect(registerLinks.length).toBeGreaterThanOrEqual(2);

    httpMock.expectNone(`${environment.apiBaseUrl}/auth/me`);
  });

  it('serves the landing page at root /, navigates to /login, and supports back navigation', async () => {
    const waitForRoute = async (expectedUrl: string) => {
      for (let i = 0; i < 60; i++) {
        if (router.url === expectedUrl) {
          return true;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      return false;
    };

    router.setUpLocationChangeListener();
    const harness = await RouterTestingHarness.create('/');
    expect(router.url).toBe('/');
    expect(harness.routeNativeElement?.textContent).toContain(
      'Your Documents. Organized. Secure. Accessible.'
    );
    httpMock.expectNone(`${environment.apiBaseUrl}/auth/me`);

    const loginAnchor = harness.routeNativeElement?.querySelector(
      'a[href="/login"]'
    ) as HTMLAnchorElement | null;
    expect(loginAnchor).not.toBeNull();
    loginAnchor!.click();

    let matchedAuthMe = false;
    for (let i = 0; i < 50; i++) {
      const reqs = httpMock.match(`${environment.apiBaseUrl}/auth/me`);
      if (reqs.length > 0) {
        reqs.forEach((req) =>
          req.flush({ success: false }, { status: 401, statusText: 'Unauthorized' })
        );
        matchedAuthMe = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(matchedAuthMe).toBe(true);
    expect(await waitForRoute('/login')).toBe(true);
    expect(location.path()).toBe('/login');

    location.back();
    expect(await waitForRoute('/')).toBe(true);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(
      'Your Documents. Organized. Secure. Accessible.'
    );
  });

  it('navigates from landing page Get Started button to /register and supports back navigation', async () => {
    const waitForRoute = async (expectedUrl: string) => {
      for (let i = 0; i < 60; i++) {
        if (router.url === expectedUrl) {
          return true;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      return false;
    };

    router.setUpLocationChangeListener();
    const harness = await RouterTestingHarness.create('/');

    const registerAnchor = harness.routeNativeElement?.querySelector(
      'a[href="/register"]'
    ) as HTMLAnchorElement | null;
    expect(registerAnchor).not.toBeNull();
    registerAnchor!.click();

    let matchedAuthMe = false;
    for (let i = 0; i < 50; i++) {
      const reqs = httpMock.match(`${environment.apiBaseUrl}/auth/me`);
      if (reqs.length > 0) {
        reqs.forEach((req) =>
          req.flush({ success: false }, { status: 401, statusText: 'Unauthorized' })
        );
        matchedAuthMe = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(matchedAuthMe).toBe(true);
    expect(await waitForRoute('/register')).toBe(true);
    expect(location.path()).toBe('/register');

    location.back();
    expect(await waitForRoute('/')).toBe(true);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(
      'Your Documents. Organized. Secure. Accessible.'
    );
  });

  it('toggles between Light Mode and Dark Mode using the navbar theme switch', () => {
    const fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const darkButton = host.querySelector(
      'button[aria-label="Switch to Dark mode"]'
    ) as HTMLButtonElement | null;
    const lightButton = host.querySelector(
      'button[aria-label="Switch to Light mode"]'
    ) as HTMLButtonElement | null;
    expect(darkButton).not.toBeNull();
    expect(lightButton).not.toBeNull();

    darkButton!.click();
    fixture.detectChanges();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    lightButton!.click();
    fixture.detectChanges();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('keeps /dashboard protected by authGuard after adding root landing route', async () => {
    await RouterTestingHarness.create('/');
    const dashNavPromise = router.navigateByUrl('/dashboard');
    let matchedAuthMe = false;
    for (let i = 0; i < 40; i++) {
      const reqs = httpMock.match(`${environment.apiBaseUrl}/auth/me`);
      if (reqs.length > 0) {
        reqs.forEach((req) =>
          req.flush({ success: false }, { status: 401, statusText: 'Unauthorized' })
        );
        matchedAuthMe = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    expect(matchedAuthMe).toBe(true);
    await dashNavPromise;
    expect(router.url).toBe('/login');
  });
});
