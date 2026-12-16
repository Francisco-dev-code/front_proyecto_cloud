// Plantilla: copia los valores reales de Firebase a environment.ts.
// `apiUrl` es la URL BASE del API Manager (sin /api); vacío = mismo origen.
export const environment = {
  production: false,
  apiUrl: '',
  kafkaAdminUrl: '',
  rabbitAdminUrl: '',
  kafkaUiUrl: 'http://localhost:8085',
  // IDaaS: Firebase Authentication (Firebase console > Configuración del proyecto > Tus apps > Web).
  // La configuración web de Firebase es pública (identifica el proyecto, no da acceso);
  // la seguridad la dan las reglas de Firebase y la validación del JWT en gateway y backend.
  firebase: {
    enabled: true,
    apiKey: 'TU_FIREBASE_API_KEY',
    authDomain: 'TU_PROYECTO.firebaseapp.com',
    projectId: 'TU_PROYECTO',
    appId: 'TU_FIREBASE_APP_ID',
  },
};
