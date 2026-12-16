import { basesApiProtegidas, esUrlApi } from './auth.config';
import { environment } from '../../../environments/environment';

describe('Configuración de autenticación', () => {
  it('protege las bases de la API, Kafka y Rabbit (todas tras el gateway)', () => {
    const bases = basesApiProtegidas();
    for (const base of [environment.apiUrl, environment.kafkaAdminUrl, environment.rabbitAdminUrl]) {
      expect(bases).toContain(base.replace(/\/+$/, ''));
    }
  });

  it('solo marca como API las rutas /api/* de esas bases', () => {
    const base = basesApiProtegidas()[0];
    expect(esUrlApi(`${base}/api/libros`)).toBe(true);
    expect(esUrlApi('https://otro-sitio.com/api/libros')).toBe(false);
  });
});
