# Biblioteca — Frontend

Interfaz web del sistema de biblioteca, hecha con **Angular 21** y **Angular Material**. Permite explorar el catálogo con portadas, gestionar préstamos y lectores, y administrar las colas de RabbitMQ y los tópicos de Kafka. Lo que ve cada persona depende de su rol.

Proyecto de la asignatura DSY1107 Desarrollo Cloud Native I (Duoc UC). El backend está en [backend-biblioteca](https://github.com/maxiromeroV05/backend-biblioteca).

## Puesta en marcha

El frontend se levanta **junto con el backend**, con un script que está en el repositorio del backend:

```powershell
# Clonar los dos repositorios en la misma carpeta
git clone https://github.com/maxiromeroV05/backend-biblioteca backend
git clone https://github.com/Francisco-dev-code/front_proyecto_cloud frontend

cd backend
.\levantar-todo.ps1          # Linux / macOS: ./levantar-todo.sh
```

Después abre http://localhost:8088. La guía completa para una primera instalación (requisitos, memoria, usuarios de prueba y problemas comunes) está en el backend: [docs/instalacion.md](https://github.com/maxiromeroV05/backend-biblioteca/blob/main/docs/instalacion.md).

## Cómo funciona

```text
Angular ── Google (OAuth 2.0 / OIDC) o email y contraseña ──► Firebase Authentication
   │◄──────────────────── ID token (JWT) ─────────────────────────┘
   │
   │  Authorization: Bearer <JWT>
   ▼
nginx  ── /api ──►  biblioteca-gateway (API Manager)  ──►  microservicios
```

- **Inicio de sesión:** Firebase Authentication. El token se renueva solo antes de vencer.
- **Llamadas a la API:** todas pasan por el API Manager. El front nunca llama directo a los microservicios. En Docker, nginx reenvía `/api` al gateway; en desarrollo lo hace el proxy de `ng serve`.
- **Roles:** al iniciar sesión, el front pide `GET /api/me` para saber el rol. Con eso decide qué menús, pantallas y botones mostrar. La autorización real la hace el backend: si alguien fuerza una acción sin permiso, recibe `403`.

| Rol | Ve en el menú |
|---|---|
| Sin sesión | Inicio y catálogo (libros, autores, categorías) |
| Invitado | Además: préstamos y notificaciones |
| Trabajador | Además: lectores, RabbitMQ y Kafka. Puede crear y editar |
| Administrador | Todo, incluido eliminar registros |

- **Portadas:** se buscan en Open Library por ISBN. Si un libro no tiene portada, se dibuja una con su título y autor.

## Desarrollo

Con el backend levantado:

```bash
npm install
npm start              # http://localhost:4200 (recarga en vivo; /api va al gateway en localhost:8090)
npm test               # pruebas unitarias (Vitest)
npm run build:prod     # build de producción en dist/
```

`npm run start:local` llama directo a los microservicios (8080, 8081 y 8082), sin pasar por el gateway. Sirve solo para depurar.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/app/core/auth/` | Sesión de Firebase, token, rol del usuario y protección de rutas por rol |
| `src/app/core/interceptors/` | Envío del JWT en cada llamada y manejo de errores HTTP |
| `src/app/core/services/` | Un servicio por recurso de la API (libros, préstamos, Kafka, RabbitMQ…) |
| `src/app/core/models/` | Tipos de datos que devuelve la API |
| `src/app/features/` | Una carpeta por pantalla: inicio, libros, autores, categorías, lectores, préstamos, notificaciones, RabbitMQ, Kafka y acceso |
| `src/app/shared/` | Componentes comunes: menú lateral, portada de libro y diálogo de confirmación |
| `src/environments/` | Configuración: dirección de la API y datos públicos de Firebase |
| `src/theme.scss`, `src/styles.css` | Tema visual (paleta, tipografía) y estilos globales |
| `Dockerfile`, `nginx.conf` | Imagen de producción: compila Angular y lo sirve con nginx |
| `docs/` | Contratos de las APIs de Kafka y RabbitMQ que usa el front |

## Configuración

`src/environments/environment.ts` contiene la configuración web de Firebase (`apiKey`, `projectId`, etc.). Esos valores son **públicos por diseño**: identifican el proyecto, pero no dan acceso a nada. La seguridad la dan la validación del JWT y los roles en el backend. Nunca agregues al repositorio claves de servicio de Firebase (*service accounts*) ni contraseñas.
