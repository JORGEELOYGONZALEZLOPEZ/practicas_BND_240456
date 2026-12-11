# Entrega · Unidad 3 · API REST híbrida E-Commerce

Todo lo necesario para evaluar la práctica está en esta carpeta. No se requieren archivos
de `Manual_VPS_API_Hibrida` ni de otras carpetas del repositorio.

## Qué revisar primero

| Documento | Contenido |
|---|---|
| [`docs/informe/Reporte_Unidad3_Equipo.pdf`](docs/informe/Reporte_Unidad3_Equipo.pdf) | Reporte técnico de 18 páginas con resultados, Swagger y anexo de diagramas. |
| [`docs/rubrica.md`](docs/rubrica.md) | Contraste criterio por criterio con la rúbrica y bloqueos externos. |
| [`docs/evidencia.md`](docs/evidencia.md) | Resumen generado de las últimas corridas (72 + 17 + 10 PASS). |
| [`docs/cobertura.md`](docs/cobertura.md) | Matriz de las 26 tablas y 4 colecciones hacia sus endpoints. |
| [`docs/modelo.md`](docs/modelo.md) | Cómo se conservan y evolucionan las 25 tablas y 3 colecciones previas. |
| [`docs/archify/`](docs/archify/) | ERD, arquitectura y secuencia en SVG, HTML y PDF. |
| [`tests/cases.md`](tests/cases.md) | Casos AU, SQL, NS, INT, GQL, SIM, LOG, VAL y VPS. |
| [`tests/manual.http`](tests/manual.http) | Peticiones listas para probar REST y GraphQL. |
| [`docs/despliegue-vps.md`](docs/despliegue-vps.md) | Despliegue, DNS, firewall, proxy inverso y reversión. |

## Criterios de la rúbrica

| # | Criterio | Estado | Evidencia |
|---|---|---|---|
| 01 | Stack previo + API en Docker Compose, redes y volúmenes | Listo para desplegar | `docker-compose.vps.yml`, `deploy/`, compose validado |
| 02 | Swagger en línea por HTTPS con peticiones reales | Verificado por HTTPS externo | `tests/results/swagger-https.jpeg`; URL contractual pendiente de DNS |
| 03 | Modelo, Schemas y diccionarios; 25 tablas y 3 colecciones | Cumplido | `docs/modelo.md`, `docs/cobertura.md`, `docs/archify/` |
| 04 | JWT propio, siete roles y cuentas técnicas | Cumplido | 8 cuentas demo, `docs/roles.md`, 72 PASS |
| 05 | CRUD, vistas e integración híbrida con fallo parcial | Cumplido | 72 PASS; `tracking_pending` en INT-05 |
| 06 | Simulación masiva parametrizable, medida y protegida | Cumplido | 17 PASS; límites por variables de entorno |
| 07 | Auditoría automática, filtrable y correlacionada | Cumplido | `tb_logs`/`col_logs` con `request_id`; LOG-01…06 |
| 08 | GraphQL conservado, protegido y trazable | Cumplido | 10 PASS; servicio aparte en `40463` |
| 09 | Reporte, Archify, OpenAPI, código y scripts | Cumplido en la carpeta | `docs/openapi.json` (64 rutas/105 operaciones), informe PDF |

## Comandos

```powershell
npm.cmd install
npm.cmd run check            # 107 archivos, 0 errores
npm.cmd run openapi:vps      # docs/openapi.json con el servidor publicado
npm.cmd run archify          # diagramas desde docs/archify/fuente
npm.cmd run report           # PDF del informe y de los diagramas
npm.cmd run evidence         # docs/evidencia.md desde tests/results
npm.cmd run check:connections
npm.cmd run test:api
npm.cmd run test:load
npm.cmd run test:graphql
```

Las variables de conexión están documentadas en `.env.example`; para el VPS se usa
`.env.vps.example`.

## Estado de la publicación

Las tres suites y Swagger se validaron por **HTTPS público** con las bases reales del VPS.
Para cerrar la entrega en el dominio definitivo faltan tres acciones que dependen del
responsable de infraestructura, no del código:

1. Crear el registro DNS `A` de `api` → `5.183.9.45`.
2. Abrir `80/443` en el firewall del VPS.
3. Autorizar el acceso SSH (o ejecutar `deploy/vps-bootstrap.sh` desde el terminal de
   hPanel) y publicar la rama `Manual_VPS_API_Hibrida`.

Los pasos exactos, con comandos y verificación, están en
[`docs/despliegue-vps.md`](docs/despliegue-vps.md).
