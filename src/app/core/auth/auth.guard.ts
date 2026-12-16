import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Exige sesión de Firebase; si no la hay, envía a /registro y luego vuelve a la ruta pedida. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isEnabled) {
    return true;
  }

  await auth.esperarSesion();
  return auth.isAuthenticated
    ? true
    : router.createUrlTree(['/registro'], { queryParams: { modo: 'login', returnUrl: state.url } });
};
