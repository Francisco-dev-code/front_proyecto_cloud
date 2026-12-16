// Usado con `npm run start:local`: mismo login con Firebase, pero la API se consume
// directamente desde los microservicios locales (sin pasar por el gateway). Solo para depurar.
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',
  kafkaAdminUrl: 'http://localhost:8081',
  rabbitAdminUrl: 'http://localhost:8082',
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
