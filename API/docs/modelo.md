# Modelo conservado y evolución · Unidad 3

La rúbrica exige **conservar y evolucionar** el modelo de las Unidades 1 y 2, no crear
una base independiente. Este documento demuestra la correspondencia exacta entre lo que ya
existía y lo que usa la API.

## 1. PostgreSQL: mismas 25 tablas, una evolución

La base sigue siendo **`ecommerce_sql`** en el mismo servidor PostgreSQL (`5.183.9.45:40456`).
El esquema `public` de la Unidad 1 está **intacto** con sus 25 tablas y sus datos.

La API trabaja en el esquema `ecommerce`, creado con migraciones reproducibles dentro de la
**misma base de datos**. Contiene 26 tablas: las 25 originales (24 con el mismo nombre y
`tb_users` renombrada a `db_users`) más una tabla puente nueva.

| Cambio | Detalle |
|---|---|
| `public.tb_users` → `ecommerce.db_users` | Se agrega `role varchar(20)` para los siete roles de la Unidad 3. El resto de columnas se conserva. |
| 24 tablas restantes | Mismo nombre, llaves y propósito: `tb_people`, `tb_products`, `tb_buyer_orders`, `tbd_order_items`, `tb_payments`, `tb_shipments`, `tb_logs`, etc. |
| Tabla nueva | `tbd_products_users_providers`: relación explícita producto–vendedor–proveedor. |
| Columnas nuevas | `tb_buyer_orders.buyer_ID` e `idempotency_key` (migración `sql/01_api_migration.sql`). |
| Objetos nuevos | 6 vistas, triggers de auditoría, roles técnicos e índices. |

Verificación (misma base, dos esquemas):

```sql
select table_schema, count(*) as tablas
from information_schema.tables
where table_schema in ('public', 'ecommerce') and table_type = 'BASE TABLE'
group by table_schema;
-- public = 25, ecommerce = 26
```

No se borró, renombró ni migró ninguna tabla de `public`; la Unidad 1 puede seguir
consultándose sin cambios.

## 2. MongoDB: mismas colecciones de negocio

La API usa el **mismo servidor MongoDB** (`5.183.9.45:40459`). La base `ecommerce_nosql` de
la Unidad 2 conserva sus 4 colecciones, sus validadores en español y sus 5 vistas.

| Colección | Unidad 2 (conservada) | Unidad 3 (evolucionada) |
|---|---|---|
| `col_users_adress` | Domicilios con `calle`, `ciudad`, `estado` | Domicilios con `street`, `city`, `state`, `is_default`, `user_id` |
| `col_products_reviews` | Reseñas con `producto_id`, `comentario` | Reseñas con `product_id`, `rating`, `comment`, `verified_purchase` |
| `col_shipment_tracking` | Seguimiento con `guia`, `estatus` | Seguimiento con `tracking_number`, `status`, `events[]` |
| `col_logs` | Bitácora de la Unidad 2 | Bitácora de la API con `request_id`, actor, rol y motor |

La base operativa es `ecommerce_hybrid_nosql` porque los validadores `$jsonSchema` de
`ecommerce_nosql` rechazan los campos en inglés con **error 121**. En lugar de romper los
datos de la Unidad 2, se creó una base dedicada en el **mismo servidor**, con las mismas
cuatro colecciones (tres de negocio y `col_logs`) y cinco vistas nuevas.

```javascript
// Mismo servidor, dos bases: la de la Unidad 2 no se modifica.
db.getSiblingDB('ecommerce_nosql').getCollectionNames()
db.getSiblingDB('ecommerce_hybrid_nosql').getCollectionNames()
// ['col_users_adress','col_products_reviews','col_shipment_tracking','col_logs']
```

> Decisión documentada: se prefiere una base dedicada en el mismo clúster antes que
> desactivar los validadores de la Unidad 2. La consolidación en una sola base se describe
> en §4 como procedimiento manual y no se ejecutó para no alterar los datos de la Unidad 2.

## 3. Trazabilidad hacia la API

| Dominio | Tablas SQL | Colecciones Mongo | Endpoints |
|---|---|---|---|
| Cuentas | `db_users`, `tb_people`, `tb_user_addresses` | `col_users_adress` | `/auth`, `/users`, `/users/:id/addresses` |
| Catálogo | `tb_products`, `tbc_categories`, `tbd_products_categories`, `tbd_products_users`, `tbd_products_users_providers` | `col_products_reviews` | `/products`, `/categories`, `/products/:id/detail` |
| Compra | `tb_carts`, `tbd_carts_items`, `tb_buyer_orders`, `tbd_order_items` | — | `/cart`, `/orders` |
| Pagos | `tb_payments`, `tb_payment_transactions`, `tb_payment_methods`, `tbc_payment_methods_types`, `tbd_user_payment_methods` | — | `/orders/:id/payments`, `/payment-methods` |
| Envíos | `tb_shipments` | `col_shipment_tracking` | `/orders/:id/tracking` |
| Posventa | `tb_returns`, `tbd_return_items`, `tb_refunds`, `tb_cancellations`, `tbd_cancellation_items`, `tbd_users_wishlist_products` | — | `/returns`, `/refunds`, `/cancellations`, `/wishlist` |
| Auditoría | `tb_logs` | `col_logs` | `/logs`, `/logs/requests/:requestId` |

La matriz completa, tabla por tabla, está en [`cobertura.md`](cobertura.md); el ERD y los
diccionarios están en [`archify/`](archify/erd-mr-ecommerce.html).

## 4. Consolidación opcional en una sola base NoSQL

Si se requiere que la API escriba en `ecommerce_nosql` sin crear otra base:

1. Respaldar las cuatro colecciones con `mongodump` (o `$out` a colecciones `backup_*`).
2. Revisar los validadores con `db.getCollectionInfos()` y ampliarlos con `collMod` para
   aceptar los campos en inglés **sin eliminar** las reglas en español.
3. Copiar los documentos de `ecommerce_hybrid_nosql` a las colecciones homónimas de
   `ecommerce_nosql`.
4. Cambiar `MONGO_DB_NAME=ecommerce_nosql` y reiniciar la API.
5. Ejecutar `npm run check:connections` y las tres suites.

El procedimiento no se ejecutó: implica modificar la base de la Unidad 2 y requiere
autorización. Mientras tanto, las dos bases viven en el mismo servidor y la API conserva las
mismas cuatro colecciones y cinco vistas.
