import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { THEME_STORAGE_KEY, ThemeService } from '../../../core/services/theme.service';
import { AppLayoutComponent } from './app-layout.component';

describe('AppLayoutComponent (Role-Based Navigation)', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;

  const regularUser: User = {
    _id: 'u1',
    name: 'Alice Regular',
    email: 'alice@example.com',
    role: 'user',
    isActive: true,
  };

  const adminUser: User = {
    _id: 'a1',
    name: 'Admin Boss',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppLayoutComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('hides Categories and User Management from regular users and displays actual user identity', () => {
    authService.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: regularUser } });

    const fixture = TestBed.createComponent(AppLayoutComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';

    expect(text).toContain('Alice Regular');
    expect(text).toContain('alice@example.com');
    expect(text).toContain('Dashboard');
    expect(text).toContain('All Documents');
    expect(text).toContain('My Documents');
    expect(text).toContain('Upload Document');
    expect(text).not.toContain('User Management');
    expect(text).not.toContain('Categories');
    expect(text).not.toContain('Activity Logs');

    const cmp = fixture.componentInstance;
    cmp.currentPath.set('/my-documents');
    expect(cmp.sectionLabel()).toBe('Workspace');
    expect(cmp.pageTitle()).toBe('My Documents');
  });

  it('shows Categories, User Management, and Activity Logs links to Admin users', () => {
    authService.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: adminUser } });

    const fixture = TestBed.createComponent(AppLayoutComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';

    expect(text).toContain('Admin Boss');
    expect(text).toContain('Categories');
    expect(text).toContain('User Management');
    expect(text).toContain('Activity Logs');

    const cmp = fixture.componentInstance;
    cmp.currentPath.set('/activity-logs');
    expect(cmp.sectionLabel()).toBe('Administration');
    expect(cmp.pageTitle()).toBe('Activity Logs');

    const root = fixture.nativeElement as HTMLElement;
    const aside = root.querySelector('aside');
    const nav = root.querySelector('aside nav');
    const footer = root.querySelector('aside > div:last-child');
    expect(aside?.className).toContain('lg:sticky');
    expect(aside?.className).toContain('lg:h-screen');
    expect(aside?.className).toContain('flex-col');
    expect(nav?.className).toContain('flex-1');
    expect(nav?.className).toContain('min-h-0');
    expect(nav?.className).toContain('overflow-y-auto');
    expect(footer?.className).toContain('mt-auto');
    expect(footer?.className).toContain('shrink-0');
  });

  it('renders sidebar theme toggle and switches between Light and Dark modes without breaking footer placement', () => {
    authService.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/login`)
      .flush({ success: true, data: { user: adminUser } });

    const themeService = TestBed.inject(ThemeService);
    const fixture = TestBed.createComponent(AppLayoutComponent);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const footer = root.querySelector('aside > div:last-child') as HTMLElement | null;
    const darkBtn = footer?.querySelector('button[aria-label="Dark mode"]') as HTMLButtonElement | null;
    const lightBtn = footer?.querySelector('button[aria-label="Light mode"]') as HTMLButtonElement | null;

    expect(footer?.className).toContain('mt-auto');
    expect(footer?.className).toContain('shrink-0');
    expect(darkBtn).toBeTruthy();
    expect(lightBtn).toBeTruthy();

    darkBtn?.click();
    fixture.detectChanges();
    expect(themeService.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(darkBtn?.getAttribute('aria-pressed')).toBe('true');

    lightBtn?.click();
    fixture.detectChanges();
    expect(themeService.isDark()).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(lightBtn?.getAttribute('aria-pressed')).toBe('true');

    // Breadcrumbs & "/" shortcut support
    const breadcrumb = root.querySelector('header nav[aria-label="Breadcrumb"]');
    expect(breadcrumb).toBeTruthy();
    const searchInput = root.querySelector('header input[type="search"]') as HTMLInputElement | null;
    expect(searchInput).toBeTruthy();

    // Official DocVault SVG logo present in sidebar and mobile top bar
    const sidebarLogo = root.querySelector('aside a[href="/dashboard"] img[src="/docvault-logo.svg"]');
    const mobileLogo = root.querySelector('header a[href="/dashboard"] img[src="/docvault-logo.svg"]');
    expect(sidebarLogo).not.toBeNull();
    expect(mobileLogo).not.toBeNull();
    expect(sidebarLogo?.className).toContain('object-contain');
    expect(mobileLogo?.className).toContain('object-contain');
  });
});
