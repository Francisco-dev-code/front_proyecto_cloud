# Pedidos360 / Biblioteca — Frontend (Angular 21 + Angular Material)

## Inicio rápido

Este front se levanta **junto con el backend**, con un solo script que está en el otro repo:

```powershell
# Clonar los dos repos en la MISMA carpeta
git clone https://github.com/maxiromeroV05/backend-biblioteca
git clone https://github.com/Francisco-dev-code/front_proyecto_cloud

cd backend-biblioteca
.\levantar-todo.ps1        # Linux/macOS: ./levantar-todo.sh
```

Abre http://localhost:8088. Requisitos, inicio de sesión (Firebase) y roles: ver el README del backend.

**Qué cambió en la EFT:**
- El login usa **Firebase Authentication**: Google (OAuth 2.0 / OpenID Connect) o correo y contraseña.
- Todas las llamadas pasan por el API Manager `biblioteca-gateway`; en Docker, nginx reenvía `/api` al gateway.
- El menú, las rutas y los botones dependen del rol (Invitado, Trabajador o Administrador), que entrega `GET /api/me`.
- Las portadas se toman de Open Library por ISBN; si un libro no tiene portada, se dibuja una propia.
- `CONFIGURACION-ENTRA-FRONTEND.md` queda solo como referencia histórica.

**Desarrollo con recarga en vivo:** con el backend levantado, ejecuta `npm install` y `npm start`, y abre http://localhost:4200. `proxy.conf.json` reenvía `/api` al gateway en `localhost:8090`.

Frontend standalone de Angular con login mediante **Firebase Authentication**. Consume el backend Spring Boot a través del API Manager **biblioteca-gateway**, enviando el JWT (ID token de Firebase) en cada llamada.

## Módulos
Inicio · Libros (CRUD + búsqueda) · Autores · Categorías · Usuarios · Préstamos (CRUD + devolución) · **Notificaciones** · **Mensajería (RabbitMQ)** · **Streaming (Kafka)**. Todas las vistas requieren sesión iniciada.

### Mensajería con RabbitMQ (EFT)
- **Mensajería**: administración del microservicio de RabbitMQ — crear/eliminar **colas** (con DLX/routing key de **DLQ** y TTL), **exchanges** y **bindings**, y **publicar mensajes de prueba** (productor).
- **Notificaciones**: tareas asíncronas procesadas por los consumidores (notificaciones, tickets, documentos) con estado `PENDIENTE/PROCESADO/FALLIDO`; actualización manual o automática cada 5 s.
- Contrato de endpoints y flujo de demostración: [`docs/CONTRATO-API-RABBITMQ.md`](docs/CONTRATO-API-RABBITMQ.md).

### Streaming con Kafka (EFT)
- **Tópicos**: crear, listar, ver configuración (particiones, réplicas, retention, cleanup policy), actualizar y eliminar.
- **Consumer groups**: miembros, tópicos suscritos y particiones asignadas.
- **Publicación**: DTO completo (`EventoMensajeria`), publicación rápida, mensaje inválido para demostrar el DLT y publicación de negocio (`POST /api/notificaciones`) que sí genera auditoría.
- **Métricas en vivo**: eventos/min, fallos, offsets, lag y distribución por partición con polling del intervalo que informa el backend.
- **Auditoría**: filtros por fecha, tipo, usuario y correlationId sobre `/api/auditoria`, con copia de `correlationId` al portapapeles.
- **Kafka UI**: enlace a `http://localhost:8085` para ver key/value de los mensajes (no se consume su API).
- Contrato y flujo de demostración: [`docs/CONTRATO-API-KAFKA-FRONTEND.md`](docs/CONTRATO-API-KAFKA-FRONTEND.md).
- Guía de evidencias EP5 (fotos, referencias `EV-xx` y rúbrica): [`docs/GUIA-EVIDENCIAS.md`](docs/GUIA-EVIDENCIAS.md) y [`docs/GUIA-EVIDENCIAS-EP5.docx`](docs/GUIA-EVIDENCIAS-EP5.docx).
- Reparto en dos partes: [`docs/GUIA-EVIDENCIAS-PARTE-A.docx`](docs/GUIA-EVIDENCIAS-PARTE-A.docx) (17 fotos) y [`docs/GUIA-EVIDENCIAS-PARTE-B.docx`](docs/GUIA-EVIDENCIAS-PARTE-B.docx) (18 fotos). Cada una incluye la puesta en marcha desde cero.

## Ejecutar
```bash
npm ci
npm start              # http://localhost:4200, /api -> gateway en localhost:8090 (proxy.conf.json)
npm run start:local    # sin gateway: llama directo a 8080/8081/8082 (solo para depurar)
npm test               # pruebas unitarias (Vitest)
npm run build:prod     # build de producción en dist/
```
En Docker (lo normal), el front lo compila y sirve `docker-compose.edge.yml` del backend en http://localhost:8088.

## Arquitectura de autenticación
```
Angular ── Google (OAuth 2.0 / OIDC) o email+clave ──► Firebase Authentication
   │◄──────────────── ID token (JWT RS256) ─────────────┘
   │  Authorization: Bearer <JWT>   (jwt.interceptor)
   ▼
nginx (/api) ──► biblioteca-gateway (valida JWT y rol; 401/403) ──► microservicios (vuelven a validar)
```
- `core/auth/auth.service.ts`: sesión de Firebase, token y rol (`GET /api/me`).
- `core/auth/rol.guard.ts`: rutas por rol mínimo (Préstamos: Invitado; Lectores, RabbitMQ y Kafka: Trabajador).
- `core/interceptors/jwt.interceptor.ts`: adjunta el token a toda URL `{base}/api/*`.
- `core/interceptors/api-error.interceptor.ts`: manejo de 401/403/404/500.
- `shared/portada/`: portada del libro (Open Library por ISBN o dibujada).

## Configuración (`src/environments/`)
| Archivo | Uso |
|---|---|
| `environment.ts` | Por defecto (dev y Docker): API en el mismo origen, vía gateway |
| `environment.localhost.ts` | `npm run start:local`: microservicios directos en 8080/8081/8082 |
| `environment.example.ts` | Plantilla |

`apiUrl` vacío significa "mismo origen" (nginx o el proxy de `ng serve` reenvían `/api` al gateway). La configuración web de Firebase (`firebase.apiKey`, `projectId`…) es pública por diseño; la seguridad la dan la validación del JWT y los roles en el gateway y el backend. Nunca agregues claves de servicio (service accounts) al repositorio.

## Endpoints consumidos
| Recurso | Endpoints |
|---|---|
| Categorías | `GET/POST /api/categorias`, `GET/PUT/DELETE /api/categorias/{id}` |
| Autores | `GET/POST /api/autores`, `GET/PUT/DELETE /api/autores/{id}` |
| Libros | `GET/POST /api/libros`, `GET/PUT/DELETE /api/libros/{id}`, `GET /api/libros/buscar?q=` |
| Usuarios | `GET/POST /api/usuarios`, `GET/PUT/DELETE /api/usuarios/{id}` |
| Mensajería | `/api/rabbit/queues\|exchanges\|bindings` (GET/POST/DELETE), `POST /api/rabbit/publish` |
| Notificaciones | `GET /api/notificaciones` |
| Préstamos | `GET/POST /api/prestamos`, `GET/PUT/DELETE /api/prestamos/{id}`, `PATCH /api/prestamos/{id}/devolver`, `GET /api/prestamos/usuario/{id}` |
| Kafka (admin) | `GET/POST /api/kafka/topics`, `GET/PUT/DELETE /api/kafka/topics/{name}`, `GET /api/kafka/consumer-groups[/{id}]`, `POST /api/kafka/publish-evento\|publish\|publish-invalid`, `GET /api/kafka/metrics` |
| Auditoría | `GET /api/auditoria?desde=&hasta=&tipo=&usuario=&correlationId=` |

## Requisitos del backend / gateway
- Con nginx/proxy el front y la API comparten origen, así que no hace falta CORS. Si se sirven por separado, el gateway debe permitir el origen del front (`CORS_ALLOWED_ORIGINS`).
- El backend y el gateway validan el ID token de Firebase: issuer `https://securetoken.google.com/<projectId>` y audience `<projectId>`.

## Estructura
```
src/app/
  core/ auth/ · interceptors/ · models/ · services/
  shared/ layout/ · confirm-dialog/
  features/ home · libros · autores · categorias · usuarios · prestamos · mensajeria · kafka · notificaciones
```
