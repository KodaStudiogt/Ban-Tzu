# Base de datos (Supabase / Postgres)

**Estado:** aplicada en el proyecto de Supabase **KodaStudio** (compartido), con el prefijo `bt_` en tablas, tipos y funciones. Ver `docs/MIGRACION-BASE-DE-DATOS.md`.

| Carpeta | Qué contiene |
|---|---|
| `migraciones/` | Cambios del esquema, en orden por fecha (`AAAAMMDDhhmmss_nombre.sql`). **Nunca se edita una migración ya aplicada**: se agrega otra. |
| `semillas/` | Datos iniciales. `01_catalogo_demo.sql` son los muebles de la maqueta; se cambia por el catálogo real del cliente. |
| `pruebas/` | Pruebas de seguridad para un Postgres local sin Supabase (también corren en GitHub Actions). |

## Tablas

`bt_perfiles` (rol: cliente, admin, ventas, taller, bodeguero, finanzas; `cajero` existe pero no se usa) · `bt_productos` · `bt_existencias` · `bt_pedidos` (empiezan en 1001, se muestran como BT-1001) · `bt_pedido_items` · `bt_favoritos` · **ERP:** `bt_gastos` · `bt_movimientos_inventario` · `bt_cotizaciones` · `bt_cotizacion_items` · `bt_pagos` · `bt_proveedores` · `bt_materiales` · `bt_movimientos_material` · `bt_entregas` (las siete últimas llegaron con las migraciones `20261222…`).

## Reglas de seguridad

- RLS activa en todas las tablas, y además permisos de tabla mínimos: el visitante solo lee `bt_productos` y `bt_existencias`. Una tabla nueva **no** queda abierta sola: su migración debe dar los `grant` que necesite.
- Topes de pedido: 30 muebles distintos por pedido y 5 pedidos cada 10 minutos por comprador.
- Al registrarse, el perfil se crea **siempre** como `cliente` (trigger). Desde la app solo se editan nombre y teléfono; el rol lo cambia IT con la `service_role`.
- Los pedidos se crean **solo** con `crear_pedido(items)`: calcula el precio en el servidor (ignora el del navegador), valida medidas y descuenta existencias en la misma transacción.
- El comprador ve solo sus pedidos y favoritos; el admin ve todo y cambia estados.
- Cada rol del equipo lee y escribe solo lo de sus secciones (la lista está en `js/modelos/permisos.js`; las políticas, en `20261222000002`). El taller y la bodega reciben los pedidos por `bt_pedidos_taller()`, sin precios ni teléfono.
- Las existencias se mueven solo con `bt_mover_existencias()` (entrada, salida o ajuste, con registro). Cada venta queda como movimiento por un trigger.
- Los precios los cambia el admin con `bt_cambiar_precio(producto, precio_normal, descuento)`: calcula el precio final, guarda el normal como `precio_anterior`, pone el sello `−N%` y anota el cambio en `bt_cambios_precio` (solo lo ve el admin).
- Acceso de administrador: `bt_cambiar_rol(correo, rol)`, solo admin y nunca para quitarse el propio.
- El trigger de registro solo crea perfil para cuentas con `app = 'ban-tzu'` (el proyecto se comparte con KodaStudio).
- La clave pública (anon/publishable) solo puede leer productos publicados y existencias.

## Probar en local (sin Supabase)

```bash
# con un Postgres 15+ corriendo y psql configurado (PGHOST, PGUSER...)
createdb bantzu
for f in database/pruebas/00_simular_supabase.sql database/migraciones/*.sql database/semillas/*.sql; do
  psql -d bantzu -v ON_ERROR_STOP=1 -f "$f"
done
psql -d bantzu -f database/pruebas/01_seguridad.sql   # 17 errores esperados, marcados en el archivo
psql -d bantzu -v ON_ERROR_STOP=1 -f database/pruebas/02_roles.sql   # sin errores: qué puede cada rol
psql -d bantzu -v ON_ERROR_STOP=1 -f database/pruebas/03_endurecimiento.sql   # sin errores: permisos mínimos y topes
```

## Aplicar en Supabase

1. Ya hecho en KodaStudio. Para otro proyecto: copiar la URL y la clave **pública** a `js/config/entorno.js`.
2. Aplicar `migraciones/` en orden (SQL Editor o `supabase db push`) y luego `semillas/`.
3. Crear el primer admin: registrarlo en la tienda y cambiar su `rol` a `admin` en `bt_perfiles` desde el panel de Supabase.
4. Correr los *advisors* de seguridad de Supabase.
