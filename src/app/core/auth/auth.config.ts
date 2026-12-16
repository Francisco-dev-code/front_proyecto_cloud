import { environment } from '../../../environments/environment';

/** true si environment.firebase tiene valores reales (no las plantillas TU_...). */
export function firebaseConfigurado(): boolean {
  const f = environment.firebase;
  return f.enabled && !!f.apiKey && !f.apiKey.startsWith('TU_') && !f.projectId.startsWith('TU_');
}

/**
 * Bases a las que el interceptor adjunta el JWT. Todas pasan por el API Manager
 * (biblioteca-gateway); una base vacía significa "mismo origen" (nginx o proxy de ng serve).
 */
export function basesApiProtegidas(): string[] {
  return [
    ...new Set(
      [environment.apiUrl, environment.kafkaAdminUrl, environment.rabbitAdminUrl].map((base) =>
        base.replace(/\/+$/, '')
      )
    )
  ];
}

/** ¿La URL es una llamada a /api/* de alguna de las bases protegidas? */
export function esUrlApi(url: string): boolean {
  return basesApiProtegidas().some((base) => url.startsWith(`${base}/api/`));
}
