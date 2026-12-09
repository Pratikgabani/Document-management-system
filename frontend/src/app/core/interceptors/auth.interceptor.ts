import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

let handlingExpiredRedirect = false;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const isApiRequest = req.url.startsWith(environment.apiBaseUrl);
  const apiReq = isApiRequest ? req.clone({ withCredentials: true }) : req;

  return next(apiReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiRequest) {
        const isAuthCheckOrSubmit =
          req.url.includes('/auth/login') ||
          req.url.includes('/auth/register') ||
          req.url.includes('/auth/logout') ||
          req.url.includes('/auth/me');

        const isOnAuthPage =
          router.url.startsWith('/login') || router.url.startsWith('/register');

        const isDeactivatedError =
          error.status === 403 &&
          typeof error.error?.message === 'string' &&
          error.error.message.toLowerCase().includes('deactivated');

        if ((error.status === 401 || isDeactivatedError) && !isAuthCheckOrSubmit) {
          const hadActiveSession = authService.isAuthenticated();
          authService.clearSession();

          if (!isOnAuthPage && !handlingExpiredRedirect) {
            handlingExpiredRedirect = true;
            if (isDeactivatedError) {
              toast.error(error.error.message, 'Account Deactivated');
            } else if (hadActiveSession) {
              toast.info('Your session has expired. Please sign in again.', 'Session Expired');
            }
            router.navigate(['/login']).finally(() => {
              handlingExpiredRedirect = false;
            });
          }
        }
      }

      return throwError(() => error);
    })
  );
};
