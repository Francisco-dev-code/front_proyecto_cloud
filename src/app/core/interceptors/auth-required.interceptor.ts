import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { esUrlApi } from '../auth/auth.config';

/**
 * La navegación por el sitio es libre, pero cualquier solicitud a /api/* de la API,
 * del administrador Kafka o del administrador Rabbit exige sesión. Si no hay sesión,
 * la solicitud NO sale y se envía al usuario a /registro.
 */
export const authRequiredInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isEnabled || auth.isAuthenticated) {
    return next(request);
  }

  if (!esUrlApi(request.url)) {
    return next(request);
  }

  if (!router.url.startsWith('/registro')) {
    void router.navigate(['/registro'], {
      queryParams: { modo: 'login', returnUrl: router.url }
    });
  }

  return throwError(
    () =>
      new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
        url: request.url,
        error: 'Debes registrarte o iniciar sesión para realizar solicitudes.'
      })
  );
};
