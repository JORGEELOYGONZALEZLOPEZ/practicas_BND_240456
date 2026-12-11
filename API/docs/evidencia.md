# Evidencia de pruebas

Documento generado con `npm run evidence` a partir de los resultados mas recientes.
Las corridas se ejecutaron contra la API expuesta por HTTPS publico (tunel temporal)
y las bases reales del VPS (PostgreSQL 40456 y MongoDB 40459).

| Suite | Comando | Casos | PASS | FAIL | SKIP | Fecha | URL base | Evidencia |
|---|---|---:|---:|---:|---:|---|---|---|
| REST, SQL, NoSQL, integracion, bitacoras y validacion | `npm run test:api` | 72 | 72 | 0 | 0 | 2026-12-11 04:07:54 UTC | https://3b84f259f7b3eaa5-201-114-3-108.serveousercontent.com | `tests/results/latest-api.json` |
| Simulacion masiva y carga | `npm run test:load` | 17 | 17 | 0 | 0 | 2026-12-11 04:08:39 UTC | https://3b84f259f7b3eaa5-201-114-3-108.serveousercontent.com | `tests/results/latest-simulation.json` |
| GraphQL (query y mutation con JWT) | `npm run test:graphql` | 10 | 10 | 0 | 0 | 2026-12-11 04:08:09 UTC | https://3b84f259f7b3eaa5-201-114-3-108.serveousercontent.com | `tests/results/latest-graphql.json` |

## Casos por fase

### api

| Caso | Estado | Detalle |
|---|---|---|
| GET /health | PASS |  |
| GET /api/v1/health | PASS |  |
| GET / (raiz informativa) | PASS |  |
| GET /docs (Swagger UI) | PASS |  |
| GET /openapi.json | PASS |  |
| GET /usuarios sin token (401) | PASS |  |
| GET /documento inexistente (404) | PASS |  |
| GET /catalogs/roles | PASS |  |
| POST /auth/login credenciales invalidas (401) | PASS |  |
| POST /auth/login superadmin | PASS |  |
| POST /auth/login admin | PASS |  |
| POST /auth/login seller | PASS |  |
| POST /auth/login buyer | PASS |  |
| POST /auth/login support | PASS |  |
| POST /auth/login common | PASS |  |
| GET /auth/me superadmin | PASS |  |
| POST /auth/logout | PASS |  |
| GET /users como buyer (403) | PASS |  |
| AU-07 GET /users como support (200 lectura) | PASS |  |
| AU-07 PATCH /users como support (403 escritura) | PASS |  |
| GET /users como admin (200) | PASS |  |
| POST /categories como buyer (403) | PASS |  |
| GET /logs como buyer (403) | PASS |  |
| GET /logs como superadmin (200) | PASS |  |
| POST /simulation/users como admin (403) | PASS |  |
| SQL-01 POST /users admin (201) | PASS |  |
| SQL-02 POST /users email duplicado (409) | PASS |  |
| SQL-03 GET /users?email= (admin) | PASS |  |
| SQL-04 PATCH /users/:id perfil propio | PASS |  |
| AU-05 PATCH /users/:id intento de escalar rol (403) | PASS |  |
| INT-01 GET /users/:id/profile | PASS |  |
| SQL-05 DELETE /users/:id admin | PASS |  |
| POST /categories superadmin (201) | PASS |  |
| GET /categories?q= | PASS |  |
| POST /products seller (201) | PASS |  |
| GET /products/:id/detail | PASS |  |
| PATCH /products/:id seller | PASS |  |
| POST /products invalido (422) | PASS |  |
| POST /orders buyer con Idempotency-Key (200/201) | PASS |  |
| POST /orders mismo Idempotency-Key (200 idempotente) | PASS |  |
| GET /orders/:id/detail | PASS |  |
| PATCH /orders/:id/status buyer intenta aceptar (403) | PASS |  |
| PATCH /orders/:id/status seller acepta | PASS |  |
| PATCH /orders/:id/status transicion invalida (422) | PASS |  |
| GET /orders?limit=5 | PASS |  |
| POST /users/:id/addresses buyer | PASS |  |
| NS-03 PATCH /users/:id/addresses/:id buyer | PASS |  |
| GET /users/:id/addresses buyer | PASS |  |
| POST /products/:id/reviews buyer | PASS |  |
| GET /products/:id/reviews | PASS |  |
| NS-07 PATCH /products/:pid/reviews/:id buyer | PASS |  |
| POST /orders/:id/tracking seller | PASS | seguimiento activo creado junto con el pedido; se reutiliza |
| GET /orders/:id/tracking | PASS |  |
| NS-11 PATCH /orders/:id/tracking/:id seller | PASS |  |
| NS-12 DELETE /orders/:id/tracking/:id admin | PASS |  |
| DELETE /products/:pid/reviews/:id buyer | PASS |  |
| DELETE /users/:id/addresses/:id buyer | PASS |  |
| GET /logs/sql superadmin | PASS |  |
| GET /logs/nosql superadmin | PASS |  |
| GET /logs combinado | PASS |  |
| GET /logs/statistics | PASS |  |
| GET /logs/requests/:requestId (correlacion) | PASS |  |
| POST /simulation/users {count:2} | PASS |  |
| GET /simulation/jobs/:id | PASS |  |
| POST /simulation/products {count:2} | PASS |  |
| POST /simulation/orders {count:2} | PASS |  |
| POST /simulation/addresses {count:2} | PASS |  |
| POST /simulation/reviews {count:2} | PASS |  |
| POST /simulation/shipment-tracking {count:2} | PASS |  |
| POST /simulation/full (lote pequeno) | PASS |  |
| GET /simulation/statistics | PASS |  |
| POST /simulation/users fuera de rango (422) | PASS |  |

### simulation

| Caso | Estado | Detalle |
|---|---|---|
| Login superadmin | PASS | superadmin@demo.mx / superadmin |
| Simulacion users-mix | PASS | 20 registros en 636 ms, job sim-mxigu4lh-29462aa9 |
| Job de usuarios recuperable | PASS | HTTP 200 |
| Simulacion products | PASS | 30 registros en 721 ms, job sim-mxigu5yf-17185ef6 |
| Simulacion orders | PASS | 30 registros en 4010 ms, job sim-mxigu6zr-5bd11786 |
| Simulacion addresses | PASS | 20 registros en 1554 ms, job sim-mxiguawc-020fa77c |
| Simulacion reviews | PASS | 10 registros en 489 ms, job sim-mxigucl2-356b22bf |
| Simulacion tracking | PASS | 40 registros en 344 ms, job sim-mxigudgc-7b4ddd87 |
| Simulacion full | PASS | 29 registros en 4106 ms, job sim-mxigue7s-017ad9aa |
| Determinismo con la misma semilla | PASS | users=3 vs 3 |
| Crecimiento de datos SQL | PASS | usuarios +18, productos +12, pedidos +12 |
| Auditoria SQL incrementada | PASS | tb_logs 142 -> 161 |
| MongoDB con documentos | PASS | domicilios=30 resenas=32 seguimiento=30 logs=283 |
| Integridad referencial SQL-NoSQL | PASS | sin referencias huerfanas |
| Historial de jobs | PASS | 10 jobs recientes |
| Bitacora SQL de simulacion | PASS | HTTP 200 |
| Bitacora NoSQL de simulacion | PASS | HTTP 200 |

### graphql

| Caso | Estado | Detalle |
|---|---|---|
| GET /health GraphQL | PASS | status=ok mongo=up sql=up |
| Login REST buyer para JWT | PASS | buyer@demo.mx / buyer |
| Login REST superadmin para auditoria | PASS | superadmin@demo.mx / superadmin |
| Producto para la resena | PASS | ID 36 |
| GQL-01 getReviewsByProduct | PASS | 0 resenas |
| GQL-02 addReview sin JWT denegada | PASS | La mutacion addReview requiere Authorization: Bearer <JWT> |
| GQL-02 addReview con JWT buyer | PASS | true Resena creada |
| Lectura cruzada GraphQL (user_id del JWT) | PASS | 1 resena(s) del buyer en GraphQL |
| Lectura cruzada REST de resenas | PASS | 1 resenas por REST |
| Auditoria de resenas en col_logs | PASS | 5 evento(s) de resena en col_logs |

> Los resultados no incluyen JWT, contrasenas ni hashes. Las URLs corresponden al
> entorno usado en la corrida (API local conectada a PostgreSQL/MongoDB del VPS).
