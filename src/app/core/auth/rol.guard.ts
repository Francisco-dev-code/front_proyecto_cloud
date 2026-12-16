import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, RolUsuario } from './auth.service';

/**
 * Exige un rol mínimo para entrar a una ruta. Sin sesión -> pantalla de acceso;
 * con sesión pero sin el rol -> inicio. El backend igual responde 403 si se fuerza.
 */
export function rolGuard(minimo: RolUsuario): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    if (!auth.isEnabled) {
      return true;
    }
    const rol = await auth.esperarRol();
    if (!auth.isAuthenticated) {
      return router.createUrlTree(['/registro'], { queryParams: { modo: 'login', returnUrl: state.url } });
    }
    return rol !== null && auth.tieneRol(minimo) ? true : router.createUrlTree(['/inicio']);
  };
}
