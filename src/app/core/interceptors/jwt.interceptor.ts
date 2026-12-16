import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AuthService } from '../auth/auth.service';
import { esUrlApi } from '../auth/auth.config';

/**
 * Agrega el ID token de Firebase (JWT) como Bearer a las llamadas /api/* que van al
 * API Manager, solo si hay sesión. Nunca redirige al login.
 */
export const jwtInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);

  if (!esUrlApi(request.url)) {
    return next(request);
  }

  return from(auth.esperarSesion().then(() => (auth.isAuthenticated ? auth.acquireToken() : null))).pipe(
    switchMap((token) =>
      next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request)
    ),
    // Si no se pudo obtener el token, la petición sale sin él y el gateway responde 401.
    catchError(() => next(request))
  );
};
