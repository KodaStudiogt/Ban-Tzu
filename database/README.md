# Base de datos (Supabase / Postgres)

**Estado:** preparada, **no aplicada**. La app todavía guarda todo en el navegador (`js/modelos/almacen.js`). Esta carpeta deja listo el esquema para cuando se conecte Supabase (ver `docs/MIGRACION-BASE-DE-DATOS.md`).

| Carpeta | Qué contiene |
|---|---|
| `migraciones/` | Cambios del esquema, en orden por fecha (`AAAAMMDDhhmmss_nombre.sql`). **Nunca se edita una migración ya aplicada**: se agrega otra. |
| `semillas/` | Datos iniciales. `01_catalogo_demo.sql` son los muebles de la maqueta; se cambia por el catálogo real del cliente. |
| `pruebas/` | Pruebas de seguridad para un Postgres local sin Supabase (también corren en GitHub Actions). |

## Tablas

`perfiles` (rol: cliente, admin, cajero, bodeguero) · `productos` · `existencias` · `pedidos` (empiezan en 1001, se muestran como BT-1001) · `pedido_items` · `favoritos`.

## Reglas de seguridad

- RLS activa en todas las tablas.
- Al registrarse, el perfil se crea **siempre** como `cliente` (trigger). Desde la app solo se editan nombre y teléfono; el rol lo cambia IT con la `service_role`.
- Los pedidos se crean **solo** con `crear_pedido(items)`: calcula el precio en el servidor (ignora el del navegador), valida medidas y descuenta existencias en la misma transacción.
- El comprador ve solo sus pedidos y favoritos; el admin ve todo y cambia estados y existencias.
- La clave pública (anon/publishable) solo puede leer productos publicados y existencias.

## Probar en local (sin Supabase)

```bash
# con un Postgres 15+ corriendo y psql configurado (PGHOST, PGUSER...)
createdb bantzu
for f in database/pruebas/00_simular_supabase.sql database/migraciones/*.sql database/semillas/*.sql; do
  psql -d bantzu -v ON_ERROR_STOP=1 -f "$f"
done
psql -d bantzu -f database/pruebas/01_seguridad.sql   # 7 errores esperados, marcados en el archivo
```

## Aplicar en Supabase

1. Crear el proyecto (cuenta del cliente) y copiar la URL y la clave **pública** a `js/config/entorno.js`.
2. Aplicar `migraciones/` en orden (SQL Editor o `supabase db push`) y luego `semillas/`.
3. Crear el primer admin: registrarlo y cambiar su `rol` a `admin` desde el panel de Supabase.
4. Correr los *advisors* de seguridad de Supabase.
