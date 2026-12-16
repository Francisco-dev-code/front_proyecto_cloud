/** Extrae un mensaje legible de un error HTTP del backend (ErrorResponse) o devuelve uno por defecto. */
export function mensajeError(error: unknown, porDefecto: string): string {
  const e = error as { status?: number; error?: { message?: string; mensaje?: string; error?: string } | null } | null;
  const delBackend = e?.error?.message ?? e?.error?.mensaje;
  if (delBackend) {
    return delBackend;
  }
  // 401/403/429 los responde el API Manager (gateway) antes de llegar al microservicio.
  switch (e?.status) {
    case 401:
      return 'Debes iniciar sesión para realizar esta acción.';
    case 403:
      return 'Tu rol no tiene permiso para esta acción.';
    case 429:
      return e?.error?.error ?? 'Demasiadas peticiones. Espera un momento.';
    default:
      return porDefecto;
  }
}
