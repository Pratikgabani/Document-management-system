import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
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
});
