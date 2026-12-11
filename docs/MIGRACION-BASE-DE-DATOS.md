# Migración de localStorage a base de datos real

**Estado:** pospuesta por decisión del equipo. Hoy todo vive en `localStorage` vía `js/modelos/almacen.js`. Este documento describe cómo hacerlo después (la opción pensada es Supabase, pero el diseño sirve para cualquier backend).

## Principios

1. Reemplazar **solo `js/modelos/almacen.js`** manteniendo el contrato de `Store` (ver ARQUITECTURA.md). La UI no debería cambiar, salvo hacer los métodos `async`.
2. Solo la **clave pública (publishable/anon)** va en el front-end. Nunca claves `service_role` ni secretos en el repo.
3. **El registro público solo crea `cliente`.** Las cuentas del equipo las crea un admin/IT (Edge Function con service role, o desde el panel de Supabase). Un usuario nunca puede asignarse su propio rol.
4. POS y ERP quedan fuera; se integrarán después sobre las mismas tablas (en especial `stock`).

## Esquema propuesto

Ya está escrito y probado en `database/migraciones/` (ver `database/README.md`). Resumen:

- `profiles` (id → `auth.users`, `name`, `phone`, `role` `cliente|admin` [futuro: `cajero|bodeguero`], `created_at`).
- `products` (id, nombre, categoría, precio base, medidas `min/base/max/etiqueta/presets`, modelo 3D) — hoy en `P` dentro de `js/modelos/catalogo.js`.
- `stock` (product_id, qty).
- `orders` (id, user_id, status, total, created_at).
- `order_items` (order_id, product_id, wood, fab, cm, qty, unit_price).
- `favorites` (user_id, product_id).

## Seguridad (RLS)

- Activar RLS en todas las tablas.
- Comprador: lee/crea solo sus `orders`/`order_items`/`favorites`; lee su `profile`.
- Admin: lee y actualiza todo (`orders.status`, `stock`).
- `profiles.role` no editable por el propio usuario; trigger que fuerza `cliente` al registrarse.
- Precio del pedido calculado/validado en servidor (no confiar en el cliente).
- Ejecutar los advisors de seguridad tras cada migración.

## Pasos

1. Crear el proyecto (decidir org, región y costo; no reutilizar proyectos de otros usos).
2. Aplicar `database/migraciones/` (esquema y RLS) y `database/semillas/`.
   Poner la URL y la clave pública en `js/config/entorno.js`.
3. Sembrar `products` y `stock` con datos reales de Bán-Tzu.
4. Crear el primer admin manualmente (IT).
5. Reescribir `js/modelos/almacen.js` con `@supabase/supabase-js` (Auth + tablas) y volver `async` las llamadas en `js/controladores/`.
6. Quitar la siembra de demo y el admin `admin@ban-tzu.gt / Admin123`.
7. Desplegar en hosting propio (Vercel u otro) y apuntar el dominio.
8. Migrar datos existentes si los hubiera (hoy son solo de demo; no se necesita).
