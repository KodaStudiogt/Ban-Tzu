# Arquitectura actual

Sitio **estático** sin build: HTML + CSS + JavaScript con **ES modules** (`<script type="module" src="js/principal.js">`). Necesita un servidor (local o Vercel); no abre con `file://`.

## Capas (MVC)

| Capa | Carpeta | Regla |
|---|---|---|
| **Modelo** | `js/modelos/` | Datos y reglas de negocio. No toca el DOM ni muestra mensajes. |
| **Vista** | `js/vistas/` | Pinta HTML, maneja el motor 3D y da formato (dinero, fechas). No guarda datos ni decide reglas; recibe lo que debe mostrar. |
| **Controlador** | `js/controladores/` | Pone los eventos, pide datos al modelo y le dice a la vista qué pintar. Comparte el estado de pantalla en `estado.js`. |

Carpetas de apoyo: `js/config/` (constantes en `app.js`, conexión en `entorno.js`), `js/datos/` (datos de demo), `styles/` (base, componentes y vistas, enlazados en orden desde `index.html` con `<link>`, no con `@import`, para que se descarguen a la vez), `database/` (esquema SQL aplicado en Supabase) y `tests/` (pruebas con Playwright).

- **`modelos/catalogo.js`** — `WOODS`, `FABS`, `CATS`, `STEPS`, `P` y reglas de precio por medida.
- **`modelos/almacen.js`** — objeto `Store` (API de datos). Elige `almacen-supabase.js` (publicado) o `almacen-local.js` (pruebas) según `js/config/entorno.js`.
- **`modelos/carrito.js`** — agregar respetando existencias, cambiar cantidad, quitar, totales.
- **`modelos/permisos.js`** — roles y qué módulos ve cada uno. **`modelos/contacto.js`** — a dónde va "Cotizar" (WhatsApp o Messenger).
- **`modelos/erp.js`** — reglas del ERP (saldos, vigencia, alertas, reportes, validaciones); sus datos en `erp-supabase.js` y `erp-local.js`. Pantallas en `vistas/erp/` y eventos en `controladores/erp/modulos.js`.
- **`vistas/motor3d.js`** — motor 3D en CSS. Cada mueble se arma con cajas de 6 caras (`transform-style: preserve-3d`); JS rota por frame y sombrea caras con variables CSS (`--pf/--pk/--pr/--pl`). Un `IntersectionObserver` anima solo los modelos visibles. Modo `relief:true`: estático en reposo; al hover `pop` va de 0→1 (`translate3d(0,-16px,110px)`) y sigue al cursor. Nunca animar `opacity` en elementos 3D (aplana el 3D).
- **`controladores/navegacion.js`** — router por hash (`#inicio`, `#catalogo`, `#cuenta`, `#admin`; nombres planos), barra y menú.
- Una vista y un controlador por pantalla: `inicio` (solo información de la empresa, sin 3D), `catalogo` (vitrina 3D, filtros y tarjetas; vista `vitrina.js` para el mueble grande), `producto`, `carrito`, `autenticacion`, `cuenta` (comprador) y `admin`.

## Seguridad y privacidad

La política de contenido (CSP) está en `vercel.json`, `_headers` y en un `<meta>` de `index.html`; permite solo scripts propios (la librería de Supabase está en `js/externos/`), conexiones al proyecto de Supabase de la tienda y los iframes de Facebook e Instagram (videos, solo al tocar reproducir). Las tipografías están en `assets/fonts/` y se declaran en `styles/base/fuentes.css`. El registro exige aceptar la política (`privacidad.html`) y contraseña de 8+ caracteres con letras y números. Detalle en [`SEGURIDAD.md`](SEGURIDAD.md).

## API de `Store` (igual en `almacen-supabase.js` y `almacen-local.js`)

Las lecturas son síncronas (salen de una copia en memoria); las escrituras son `async` y devuelven `{error}` si algo falla.

| Método | Descripción |
|---|---|
| `init()` / `refresh()` | Conecta y carga lo que le toca al usuario (todo si es admin). En local siembra la demo. |
| `register({name,email,phone,pass})` | Crea la cuenta, **siempre** como cliente. Puede devolver `{pendiente}` si Supabase pide confirmar el correo. |
| `login(email,pass)` / `logout()` / `user()` | Sesión. |
| `users()` / `setRole(email,rol)` | Usuarios (admin) y dar o quitar acceso de administrador. |
| `orders()` / `mine(email)` | Todos los pedidos (admin) / los del usuario. |
| `place(user,cart)` | Crea el pedido; el servidor calcula precio y descuenta existencias. |
| `setStatus(id,status)` | `Recibido → En fabricación → Listo para entrega → Entregado`. |
| `stock(id)` / `moverStock(id,tipo,cantidad,nota)` / `setStock(id,n)` | Existencias; cada entrada, salida o ajuste queda en `movimientos()`. Las ventas se registran solas. |
| `cambiarPrecio(id,precio,descuento)` / `cambiosPrecio()` | Precio normal y descuento (0 a 90 %) desde Inventario. Actualiza el catálogo (`p.p`, `p.old`, sello `−N%`) y deja el cambio en el historial. |
| `gastos()` / `addGasto(g)` / `delGasto(id)` | Gastos del negocio (admin). |
| `favs()` / `toggleFav()` | Favoritos. |
| `cart()` / `setCart()` | Carrito (siempre en el navegador hasta confirmar). |

## Roles al ingresar

- **Equipo** → `#admin`, el ERP. El administrador ve todo; ventas, taller, bodega y finanzas ven solo sus secciones, según `js/modelos/permisos.js`.
- **Cliente** → `#catalogo`, la tienda; su panel de compras está en `#cuenta`.
- La seguridad no depende de la pantalla: la RLS de Supabase solo deja a cada rol leer y escribir lo suyo.

## Medidas y precio

`p.sz = [min, base, max, etiqueta, [[preset, cm], ...]]`; `unitPrice(p, cm) = round(p.p * cm / base / 10) * 10`. En 3D la medida se aplica con `scale3d(sx,1,1)`.

## Restricciones de despliegue

- La app publicada solo habla con su proyecto de Supabase (`dglmtxbkfwjchxigmavc.supabase.co`). Si cambia de proyecto, hay que cambiar ese dominio en la CSP de `vercel.json`, `_headers` e `index.html`.
- Las pruebas automáticas reemplazan `entorno.js` por el modo local: no tocan la base real.

## Rendimiento del 3D

Los muebles son cajas de CSS 3D (`js/vistas/motor3d.js`). Para que no se trabe:
- La página de inicio no lleva muebles 3D; todos viven en `#catalogo`, que se arma la primera vez que se abre.
- Cada tarjeta arma su mueble cuando está por entrar a la pantalla (`alVer`), no todos al cargar.
- El sombreado de las caras se redondea y solo se escribe cuando cambia. Antes se escribía en cada cuadro y obligaba a repintar todas las caras.
- Las cajas no tienen cara de abajo, porque la cámara siempre mira desde arriba.
- Los modelos fuera de pantalla no se animan.

## Velocidad en celulares modestos

- **La página no espera a la base de datos.** `js/principal.js` pinta el inicio o el catálogo de inmediato con el catálogo que viene en el código; la sesión, las existencias y los precios llegan después y solo se repintan las tarjetas (`actualizarCatalogo`). `#cuenta` y `#admin` sí esperan la sesión.
- **Módulos en paralelo.** `index.html` tiene un `<link rel="modulepreload">` por cada módulo, para no bajar los imports uno tras otro. `npm run check` falla si falta o sobra alguno.
- **Fuentes sin bloquear.** Se descargan con `preload` y `principal.js` las activa; mientras tanto se ve la letra del sistema.
- **Modo liviano** (`motor3d.js`): con 4 núcleos o menos, 4 GB de memoria o menos, ahorro de datos o "reducir movimiento", la vitrina gira a 30 cuadros por segundo, las caras de los muebles van sin textura ni borde y la barra y los diálogos no usan desenfoque.

Medición (Playwright, red 4G lenta con 150 ms de latencia, CPU 6 veces más lenta, Supabase simulado): el catálogo aparecía a los 3.5 s y ahora a los 1.7 s.
