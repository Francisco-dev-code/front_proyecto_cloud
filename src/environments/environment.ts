// Entorno por defecto (producción y desarrollo). Toda llamada pasa por el API Manager
// (biblioteca-gateway). apiUrl vacío = mismo origen:
//  - en Docker, nginx reenvía /api/** y /gateway/** al gateway (ver nginx.conf);
//  - con `npm start`, el proxy de ng serve hace lo mismo hacia localhost:8090 (proxy.conf.json).
export const environment = {
  production: true,
  apiUrl: '',
  kafkaAdminUrl: '',
  rabbitAdminUrl: '',
  // Solo enlace visual a la consola de Kafka; Angular no consume su API.
  kafkaUiUrl: 'http://localhost:8085',
  // IDaaS: Firebase Authentication (Firebase console > Configuración del proyecto > Tus apps > Web).
  // La configuración web de Firebase es pública (identifica el proyecto, no da acceso);
  // la seguridad la dan las reglas de Firebase y la validación del JWT en gateway y backend.
  firebase: {
    enabled: true,
    apiKey: 'AIzaSyBo2CULG-VhxWq16LjfCG6TCYWAUuqVY_g',
    authDomain: 'bliblioteca-cloud.firebaseapp.com',
    projectId: 'bliblioteca-cloud',
    appId: '1:466134117797:web:3782124440373351b0cc4c',
  },
};
