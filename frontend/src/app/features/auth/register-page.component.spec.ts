import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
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
});
