import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.getToken();
  if (!token) {
    return router.createUrlTree(['/login']);
  }

  if (authService.currentUser()) {
    return true;
  }

  return authService.fetchCurrentUser().pipe(
    map(() => true),
    catchError(() => {
      authService.clearSession();
      return of(router.createUrlTree(['/login']));
    })
  );
};

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.getToken() && authService.currentUser()) {
    return router.createUrlTree(['/dashboard']);
  }

  if (authService.getToken()) {
    return authService.fetchCurrentUser().pipe(
      map(() => router.createUrlTree(['/dashboard'])),
      catchError(() => {
        authService.clearSession();
        return of(true);
      })
    );
  }

  return true;
};

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (authService.isAdmin()) {
    return true;
  }

  toast.error('Administrator access is required for that section.', 'Access Denied');
  return router.createUrlTree(['/dashboard']);
};
