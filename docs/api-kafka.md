# Contrato API Kafka consumido por el frontend

Fuente: contrato entregado por el equipo de backend. El navegador **no habla el protocolo Kafka**:
publica y consulta eventos a través de los microservicios Spring Boot, siempre con el JWT de Firebase
y pasando por el API Manager (`biblioteca-gateway`).

## Bases y autenticación

| Microservicio                            | Base local              | Rutas                                                                                                     |
| ---------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------- |
| API principal (`biblioteca-api`)         | `http://localhost:8080` | `/api/libros`, `/api/autores`, `/api/usuarios`, `/api/prestamos`, `/api/notificaciones`, `/api/auditoria` |
| Admin Kafka (`biblioteca-admin-kafka`)   | `http://localhost:8081` | `/api/kafka/**`                                                                                           |
| Admin Rabbit (`biblioteca-admin-rabbit`) | `http://localhost:8082` | `/api/rabbit/**` (sin cambios)                                                                            |

Desde el front, las tres se consumen por el gateway en el mismo origen (`/api/...`); en
`src/environments/` las bases son `apiUrl`, `kafkaAdminUrl` y `rabbitAdminUrl` (vacías = mismo origen).
`kafkaUiUrl` (`http://localhost:8085`) es solo un enlace visual: el front no consume la API de Kafka UI
ni le envía el JWT.
`jwt.interceptor` adjunta `Authorization: Bearer <ID token de Firebase>` a toda llamada `{base}/api/*`.
Las pantallas de Kafka exigen rol **Trabajador** (ver y publicar); crear o borrar tópicos exige **Administrador**.

## Tópicos declarados por el backend

| Tópico                          | Particiones | Réplicas |          Retención | cleanup.policy | Consumer group              |
| ------------------------------- | ----------: | -------: | -----------------: | -------------- | --------------------------- |
| `biblioteca.notificaciones`     |           3 |        3 | 604800000 (7 días) | delete         | `biblioteca-notificaciones` |
| `biblioteca.prestamos`          |           3 |        3 | 604800000 (7 días) | delete         | `biblioteca-prestamos`      |
| `biblioteca.notificaciones.DLT` |           3 |        3 |    86400000 (24 h) | delete         | `biblioteca-dlt`            |
| `biblioteca.prestamos.DLT`      |           3 |        3 |    86400000 (24 h) | delete         | `biblioteca-dlt`            |

Clúster: 3 ZooKeeper + 3 brokers, `min.insync.replicas=2`, `acks=all`,
`auto.create.topics.enable=false`. Kafka UI en `http://localhost:8085`.

## DTO publicado por el front

```json
{
  "id": "msg-123",
  "tipo": "PRESTAMO_CREADO",
  "destinatario": "ana@correo.cl",
  "contenido": "Préstamo creado para el libro Clean Code",
  "fechaEnvio": "2026-11-27T10:15:30.123Z",
  "correlationId": "7f1a1f0e-8e2a-4f46-9c7b-1a2b3c4d5e6f",
  "usuario": "ana@correo.cl"
}
```

`tipo` ∈ `NOTIFICACION | TICKET | DOCUMENTO | PRESTAMO_CREADO | PRESTAMO_DEVUELTO`.
El front genera `id` y `correlationId` con UUID, `fechaEnvio` con ISO-8601 y toma `usuario` del
claim `preferred_username` del token. La key del mensaje es `id`. No se usa Schema Registry.

## Endpoints y vista que los consume

| Vista (ruta `/kafka`) | Endpoint                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Tópicos               | `GET/POST /api/kafka/topics`, `GET/PUT/DELETE /api/kafka/topics/{name}`                                                           |
| Consumer groups       | `GET /api/kafka/consumer-groups`, `GET /api/kafka/consumer-groups/{groupId}`                                                      |
| Publicar evento       | `POST /api/kafka/publish-evento` (DTO completo), `POST /api/kafka/publish` (rápido), `POST /api/kafka/publish-invalid` (demo DLT) |
| Métricas en vivo      | `GET /api/kafka/metrics`, polling con `pollingIntervalSeconds` de la propia respuesta (5 s por defecto)                           |
| Auditoría             | `GET /api/auditoria?desde=&hasta=&tipo=&usuario=&correlationId=`                                                                  |
| Publicación negocio   | `POST /api/notificaciones` (API principal, genera auditoría; los productores de `/api/kafka/**` no la generan)                     |

Respuestas de publicación: `{ "mensaje": "...", "id": "...", "estado": "PENDIENTE" }`.
`POST /api/notificaciones` responde `202` y el `correlationId` se obtiene en `/api/auditoria`;
la tabla permite copiarlo para reutilizarlo como filtro exacto.
Las métricas incluyen `eventsPerMinute`, `failures`, `committedOffsets`, `lagByTopic` y
`distribution` con `committedOffset`, `endOffset` y `lag` por partición.

## Flujo de demostración desde el front

1. Levantar todo con `levantar-todo.ps1` desde el repo del backend.
2. Iniciar sesión como trabajador o administrador en `http://localhost:8088`.
3. Abrir **Streaming (Kafka) → Tópicos**: ver los 4 tópicos con 3/3 y su configuración; crear
   `biblioteca.demo` y aumentar sus particiones.
4. Abrir **Consumer groups**: ver `biblioteca-notificaciones`, `biblioteca-prestamos` y `biblioteca-dlt`
   con sus miembros y particiones asignadas.
5. Abrir **Publicar evento**: enviar un `PRESTAMO_CREADO` con `correlationId` propio y verificar en
   Kafka UI la key y los 7 campos del value.
6. Abrir **Métricas en vivo**: repetir publicaciones y comprobar que suben `eventsPerMinute`, avanzan
   los `committedOffsets` y baja el `lag`.
7. Pulsar **Simular fallo**: tras los reintentos aparece `biblioteca.notificaciones.DLT` y aumenta `failures`.
8. En **Publicar evento → Publicación de negocio**, enviar una notificación con `POST /api/notificaciones`.
   Abrir **Auditoría**: filtrar por `correlationId` (botón de copia) y mostrar `mensajeId`, `canal`,
   `estado` y `fechaProcesamiento`.
9. Volver a **Mensajería (RabbitMQ)** y **Notificaciones** para evidenciar que la integración previa sigue igual.
