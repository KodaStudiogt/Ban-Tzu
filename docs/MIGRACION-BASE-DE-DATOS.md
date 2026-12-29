# Base de datos: Supabase

**Estado (12 dic 2026):** conectada. La app publicada usa Supabase para usuarios, pedidos, inventario y gastos.
El modo `local` (todo en el navegador, con datos de demo) sigue existiendo para las pruebas automáticas.

## Dónde vive

- Proyecto de Supabase **KodaStudio** (`dglmtxbkfwjchxigmavc`), compartido con el sitio de KodaStudio por decisión del dueño
  (el plan gratis no permitía un proyecto más). Por eso todo lo de Bán-Tzu lleva el prefijo **`bt_`** (KodaStudio usa `kc_`).
- Si más adelante el cliente tiene su propio proyecto, se aplican las mismas migraciones ahí y se cambian la URL y la clave en `js/config/entorno.js`.

## Cómo está armado

- `js/config/entorno.js`: `modo:'supabase'`, la URL del proyecto y la **clave publicable** (pública por diseño; lo que protege los datos es la RLS).
  Nunca va aquí la `service_role`.
- `js/modelos/almacen.js` elige el almacén: `almacen-supabase.js` o `almacen-local.js`. Los dos tienen la misma API
  (lecturas síncronas desde memoria, escrituras `async` que devuelven `{error}` si algo falla).
- El cliente de Supabase (`@supabase/supabase-js`, versión fija) se sirve desde `js/externos/`, ya empaquetado; el sitio sigue sin build.

## Roles

- Quien se registra en la tienda queda como **cliente** (trigger en la base; solo para registros con `app = 'ban-tzu'`).
- Al ingresar, el **equipo** (administrador, ventas, taller, bodega, finanzas) va directo al ERP (`#admin`) y el **cliente** a la tienda (`#catalogo`).
- Un administrador da o quita acceso desde **Equipo** (`bt_cambiar_rol`): la persona primero crea su cuenta en la tienda.
- El **primer administrador** se crea a mano: registrarse en la tienda y cambiar su `rol` a `admin` en `bt_perfiles`
  (SQL Editor o Table Editor de Supabase).

## Ajustes de Auth que hace el dueño en Supabase

1. **Confirmación de correo:** el correo integrado de Supabase solo envía a miembros del equipo y con un límite por hora.
   Mientras no haya un SMTP propio (por ejemplo Resend), conviene apagar *Confirm email* en
   Authentication › Sign In / Providers › Email. Con la confirmación encendida, la app avisa al cliente que revise su correo.
2. **URL del sitio:** en Authentication › URL Configuration poner `https://ban-tzu.vercel.app` como Site URL y agregarla a Redirect URLs,
   para que los enlaces de los correos regresen a la tienda.

## Pendiente

- Catálogo administrable desde el panel (hoy los muebles y sus modelos 3D están en `js/modelos/catalogo.js`; la base tiene la misma lista en `bt_productos`).
- Pago en línea y punto de venta.
