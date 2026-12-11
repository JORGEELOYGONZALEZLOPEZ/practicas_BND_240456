# Cumplimiento de la rúbrica · Unidad 3

Guía de referencia: **UTXJ · 7B ITIID · BDN · Prácticas y Tareas**, Unidad 3
(Optativa I, Bases de Datos en la Nube), 17 páginas.

Este documento contrasta **cada fase** y **cada criterio técnico de aceptación**
con el estado real del proyecto y su evidencia. No sustituye al reporte; sirve
para que el equipo sepa qué falta antes de la evaluación.

Leyenda:

- **Cumplido**: implementado y con evidencia reproducible.
- **Parcial**: implementado, pero falta la ejecución remota en el VPS.
- **Pendiente**: requiere una acción externa (SSH, DNS, firewall o panel).

## 1. Resumen de criterios técnicos de aceptación

| # | Criterio (guía, p. 17) | Estado | Evidencia / brecha |
|---|---|---|---|
| 01 | El VPS conserva PostgreSQL, pgAdmin, MongoDB, Mongo Express y GraphQL, e incorpora la API REST en Docker Compose con redes y volúmenes persistentes. | **Parcial** | Servicios de las Unidades 1–2 verificados en `5.183.9.45` (PG `40456`, pgAdmin `40458`, Mongo `40459`, Mongo Express `40460`, GraphQL `40461`). La API está lista en `docker-compose.vps.yml`, pero **el contenedor no se ha publicado** (`40462` cerrado). Falta SSH. |
| 02 | Swagger UI accesible en línea por HTTPS, con peticiones reales y todos los endpoints documentados. | **Cumplido (HTTPS externo)** | Swagger UI respondió `200` desde una red externa por HTTPS, con **64 rutas / 105 operaciones** y seguridad Bearer JWT; captura en `tests/results/swagger-https.jpeg`. Las suites también se ejecutaron contra esa URL. La URL contractual `api.proyectos-integradores-7b-itiid.tech` sigue pendiente porque el subdominio no tiene registro DNS y `80/443` están cerrados. |
| 03 | Modelo MR, Schemas NoSQL y diccionarios coinciden con lo desplegado; 25 tablas y 3 colecciones trazadas a la API. | **Cumplido** | El esquema `ecommerce` tiene **26 tablas** y **6 vistas**; MongoDB tiene **4 colecciones** (3 de negocio + `col_logs`) y **5 vistas**. `docs/cobertura.md` traza las 26 tablas. Los tres diagramas (ERD, arquitectura y secuencia) están exportados a `docs/archify/` en SVG, HTML imprimible y PDF con `npm run archify` y `npm run report`. |
| 04 | JWT propio, siete roles (incluido visitante anónimo), control de recursos ajenos y cuentas técnicas documentadas. | **Cumplido** | `POST /auth/login`, `GET /auth/me`, registro público forzado a `common`; 8 cuentas demo (dos `seller` y dos `buyer`); 72 casos PASS. Roles técnicos SQL en `sql/02_db_roles.sql` y MongoDB en `mongodb/01_users_roles.js`. |
| 05 | CRUD, vistas y operaciones híbridas funcionan; referencias válidas; se demuestra un fallo parcial. | **Cumplido (local con BD del VPS)** | `test:api` **72 PASS** contra PostgreSQL/MongoDB reales del VPS. Fallo parcial documentado (`tracking_pending`, INT-05) y compensación de domicilios. |
| 06 | Simulación masiva parametrizable, coherente, medida y protegida. | **Cumplido** | `POST /simulation/*` y `GET /simulation/jobs/:id`; solo `superadmin`; límites `SIMULATION_MAX_*`; `test:load` **17 PASS**. |
| 07 | `tb_logs` y `col_logs` registran CRUD, errores y denegados; se filtran y correlacionan sin secretos. | **Cumplido** | Eventos automáticos con `request_id`; `GET /logs`, `/logs/sql`, `/logs/nosql`, `/logs/requests/:requestId`, `/logs/statistics`; casos LOG-01…06 en `test:api`. |
| 08 | GraphQL conserva query y mutation, con protección y trazabilidad; los datos persisten al reiniciar. | **Parcial** | GraphQL heredado de la Unidad 2 sigue en `40461`; el servicio mejorado (`40463`) exige JWT, audita en `col_logs` y pasó **10 PASS**. Persistencia tras reinicio: se verificará al desplegar. |
| 09 | Reporte, exportaciones de Archify, OpenAPI, código y scripts en el repositorio privado, con instrucciones y evidencias. | **Parcial** | Reporte HTML/PDF, `docs/openapi.json`, código y evidencias JSON. El `git push` está **denegado** para la cuenta actual (`403`); la rama `Manual_VPS_API_Hibrida` se crea localmente y queda pendiente de publicar. |

## 2. Fases de la guía

| Fase | Actividad | Estado | Notas |
|---|---|---|---|
| A | Arquitectura y preparación del VPS | **Parcial** | Servicios y puertos inventariados; backup de datos previos pendiente de ejecutar en el VPS. La API no está levantada. |
| B | Modelo MR, Schemas y diccionarios en Archify | **Cumplido** | Fuentes en `Manual_VPS_API_Hibrida/.archify/` (ERD de 26 tablas, arquitectura y secuencia). Exportaciones legibles en `docs/archify/` (`.svg`, `.html` y `.pdf`). |
| C | Autenticación JWT y autorización | **Cumplido** | Siete roles, bcrypt, claims `sub/role/iat/exp`, recarga de rol por petición, 401/403, propiedad. |
| D | Contrato REST y cobertura SQL | **Cumplido** | Prefijo `/api/v1`; 64 rutas; paginación y límites; errores 400/422/401/403/404/409/503; matriz en `docs/cobertura.md`. |
| E | CRUD NoSQL, integración híbrida y GraphQL | **Cumplido (local con BD del VPS)** | Tres colecciones con validadores; operaciones `profile`, `detail`, pedido+seguimiento; GraphQL probado por separado. |
| F | Simulación masiva | **Cumplido** | Jobs con `job_id`, conteos, duración y errores; semilla reproducible. |
| G | Auditoría y trazabilidad híbrida | **Cumplido** | Eventos de API y de persistencia; correlación por `request_id`; índices en `tb_logs`/`col_logs`. |
| H | Swagger UI y despliegue en el VPS | **Pendiente** | Bloqueado por DNS + firewall + SSH. Ver §4. |
| I | Casos de prueba y evidencias | **Cumplido en local; pendiente VPS-01…03** | 72 + 17 + 10 PASS; falta repetirlos contra la URL pública. |
| J | Reporte técnico y entregables | **Parcial** | Reporte y PDF generados; falta publicar la rama y adjuntar la URL en línea. |

## 3. Evidencia disponible

| Evidencia | Ubicación | Resultado |
|---|---|---|
| Verificación de conexiones al VPS | `npm run check:connections` | **16 OK · 0 WARN · 0 FAIL** |
| Verificación remota de servicios | `npm run check:remote` · `tests/results/remote-2026-12-11T04-06-36-146Z.json` | **7 PASS · 3 WARN · 0 FAIL** (WARN: GraphQL 40463 opcional, esquema heredado y DNS del túnel) |
| Suite REST/NoSQL/integración/auditoría | `tests/results/api-2026-12-11T04-07-54-028Z.json` | **72 PASS · 0 FAIL · 0 SKIP** por HTTPS público |
| Simulación y carga | `tests/results/simulation-2026-12-11T04-08-39-979Z.json` | **17 PASS · 0 FAIL · 0 SKIP** por HTTPS público |
| GraphQL mejorado | `tests/results/graphql-2026-12-11T04-08-09-916Z.json` | **10 PASS · 0 FAIL · 0 SKIP** por HTTPS público |
| Swagger UI | `tests/results/swagger-https.jpeg` | `200` desde red externa; 105 operaciones visibles |
| Contrato OpenAPI | `docs/openapi.json` | 64 rutas, 105 operaciones, Bearer JWT |
| Cobertura de tablas y colecciones | `docs/cobertura.md` | 26 tablas + 4 colecciones |
| Modelo conservado y evolución | `docs/modelo.md` | 25 tablas de `public` → 26 de `ecommerce`; 3 colecciones + `col_logs` |
| Matriz de roles | `docs/roles.md` | Siete roles y reglas de propiedad |
| Casos de prueba | `tests/cases.md` | AU, SQL, NS, INT, GQL, SIM, LOG, VAL, VPS |
| Despliegue | `docs/despliegue-vps.md`, `deploy/vps-bootstrap.sh` | Compose, migraciones, seed y healthchecks |
| Modelo y diagramas | `docs/archify/` (`.html`, `.svg`, `.pdf`) y `.archify/` (fuente) | ERD, arquitectura y secuencia |
| Reporte técnico | `docs/informe/Reporte_Unidad3_Equipo.html` y `.pdf` | 16 páginas con evidencias y anexo de diagramas |
| Resumen de evidencias | `docs/evidencia.md` | Generado con `npm run evidence` |

> Las suites se ejecutaron contra la **API expuesta por HTTPS público** (túnel temporal)
> conectada a las **bases reales del VPS** (PostgreSQL 16.15 en `40456`, esquema
> `ecommerce`; MongoDB 8.3 en `40459`, base dedicada `ecommerce_hybrid_nosql`). El
> contenedor de la API todavía no se publica en el puerto `40462` del VPS ni en el dominio
> definitivo, porque faltan DNS, firewall y SSH.

## 4. Bloqueos externos y cómo resolverlos

### 4.1 DNS del subdominio

`api.proyectos-integradores-7b-itiid.tech` **no tiene registro**. El dominio
raíz sí resuelve a `5.183.9.45` (nameservers `*.dns-parking.com`, Hostinger).

En hPanel → Dominios → DNS:

```text
Tipo: A
Nombre: api
Valor: 5.183.9.45
TTL: 300
```

### 4.2 Firewall

Los puertos `80`, `443`, `40462` y `40463` están cerrados/filtrados. Abrir en
hPanel → VPS → Firewall (y en `ufw` si está activo):

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80,443/tcp
sudo ufw allow 40462/tcp   # solo durante pruebas directas
sudo ufw allow 40463/tcp   # solo durante pruebas directas
```

### 4.3 Acceso al servidor

Se necesita una de estas opciones:

1. Autorizar la clave pública
   `C:\Users\gonlo\.ssh\opencode_vps_ed25519.pub`
   (`ssh-ed25519 AAAA… opencode-vps`) en `/root/.ssh/authorized_keys`, o
2. Proporcionar usuario y contraseña SSH por un canal privado, o
3. Iniciar sesión en hPanel y usar el **terminal del navegador** para ejecutar
   `deploy/vps-bootstrap.sh`.

### 4.4 Repositorio

`git push` devuelve `403` porque la cuenta autenticada (`JORGEELOYGONZALEZLOPEZ`)
no es colaboradora de `Osmar-G/practicas_BND_240036`. Hay que agregarla como
colaboradora o publicar desde la cuenta propietaria.

## 5. Secuencia para cerrar los pendientes

1. Crear el registro DNS `api` y abrir `80/443`.
2. Autorizar SSH (o abrir el terminal de hPanel).
3. Copiar el proyecto al VPS y editar `.env.vps` (secretos reales).
4. Ejecutar `bash deploy/vps-bootstrap.sh` con las credenciales root de Mongo.
5. Instalar Caddy/Nginx y obtener el certificado de
   `api.proyectos-integradores-7b-itiid.tech`.
6. Ejecutar desde un equipo externo:

```powershell
$env:API_URL='https://api.proyectos-integradores-7b-itiid.tech'
$env:GRAPHQL_URL='https://api.proyectos-integradores-7b-itiid.tech/graphql'
$env:SEED_PASSWORD='<clave-demo>'
npm run check:remote
npm run test:api
npm run test:load
npm run test:graphql
```

7. Reiniciar sin borrar volúmenes y comprobar persistencia (VPS-02).
8. Exportar las capturas de Swagger, las bitácoras y el PDF final.

## 6. Nota sobre la integración con la Unidad 1

La base `ecommerce_sql` conserva el esquema `public` original (25 tablas de la
Unidad 1) **sin modificarlo**. La API trabaja en el esquema `ecommerce`, que es
la evolución del modelo (26 tablas: agrega `role` a las cuentas, la tabla
`tbd_products_users_providers` y las columnas de idempotencia), dentro de la
**misma base de datos**; no es una base independiente. `public` queda como
respaldo de la Unidad 1 y `ecommerce` se genera con migraciones reproducibles
(`sql/00_schema_postgresql.sql` a `sql/05_graphql_reader.sql`). Si el docente
exige que la API lea directamente las 25 tablas de `public`, el cambio se
documenta como migración adicional, sin destruir los datos actuales.
