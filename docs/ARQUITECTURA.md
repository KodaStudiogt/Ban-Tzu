# Arquitectura actual

Sitio **estático** sin build: HTML + CSS + JavaScript con **ES modules** (`<script type="module" src="js/principal.js">`). Necesita un servidor (local o Vercel); no abre con `file://`.

## Capas (MVC)

| Capa | Carpeta | Regla |
|---|---|---|
| **Modelo** | `js/modelos/` | Datos y reglas de negocio. No toca el DOM ni muestra mensajes. |
| **Vista** | `js/vistas/` | Pinta HTML, maneja el motor 3D y da formato (dinero, fechas). No guarda datos ni decide reglas; recibe lo que debe mostrar. |
| **Controlador** | `js/controladores/` | Pone los eventos, pide datos al modelo y le dice a la vista qué pintar. Comparte el estado de pantalla en `estado.js`. |

Carpetas de apoyo: `js/config/` (constantes en `app.js`, conexión en `entorno.js`), `js/datos/` (datos de demo), `styles/` (base, componentes y vistas, enlazados en orden desde `index.html` con `<link>`, no con `@import`, para que se descarguen a la vez), `database/` (esquema SQL listo para Supabase) y `tests/` (pruebas con Playwright).

- **`modelos/catalogo.js`** — `WOODS`, `FABS`, `CATS`, `STEPS`, `P` y reglas de precio por medida.
- **`modelos/almacen.js`** — objeto `Store` (API de datos). **Es la frontera de datos:** al migrar a una base de datos real solo cambia este archivo.
- **`modelos/carrito.js`** — agregar respetando existencias, cambiar cantidad, quitar, totales.
- **`vistas/motor3d.js`** — motor 3D en CSS. Cada mueble se arma con cajas de 6 caras (`transform-style: preserve-3d`); JS rota por frame y sombrea caras con variables CSS (`--pf/--pk/--pr/--pl`). Un `IntersectionObserver` anima solo los modelos visibles. Modo `relief:true`: estático en reposo; al hover `pop` va de 0→1 (`translate3d(0,-16px,110px)`) y sigue al cursor. Nunca animar `opacity` en elementos 3D (aplana el 3D).
- **`controladores/navegacion.js`** — router por hash (`#inicio`, `#catalogo`, `#cuenta`, `#admin`; nombres planos), barra y menú.
- Una vista y un controlador por pantalla: `inicio` (solo información de la empresa, sin 3D), `catalogo` (vitrina 3D, filtros y tarjetas; vista `vitrina.js` para el mueble grande), `producto`, `carrito`, `autenticacion`, `cuenta` (comprador) y `admin`.

## API de `Store` (contrato a respetar al migrar)

| Método | Descripción |
|---|---|
| `init()` | Siembra datos de demo si está vacío. |
| `register({name,email,phone,pass})` | Crea usuario, **siempre** `role:'cliente'`. |
| `createTeam({name,email,pass})` | Crea usuario `role:'admin'` sin cambiar la sesión actual (solo admin). |
| `login(email,pass)` / `logout()` | Sesión. |
| `orders()` / `mine()` | Todos los pedidos (admin) / pedidos del usuario. |
| `place(user,cart)` | Crea pedido con ítems `{pid,wood,fab,cm,qty,price}`. |
| `setStatus(id,status)` | Cambia estado: `Recibido → En fabricación → Listo para entrega → Entregado`. |
| `stock()` / `setStock()` | Inventario. |
| `favs()` / `toggleFav()` | Favoritos. |
| `cart()` / `setCart()` | Carrito. |

## Medidas y precio

`p.sz = [min, base, max, etiqueta, [[preset, cm], ...]]`; `unitPrice(p, cm) = round(p.p * cm / base / 10) * 10`. En 3D la medida se aplica con `scale3d(sx,1,1)`.

## Restricciones de despliegue

- Si se publica como artifact de claude.ai, el CSP **bloquea fetch/XHR/WebSocket a otros hosts**: ahí solo funciona la versión localStorage. Una versión conectada a base de datos requiere hosting propio (p. ej. Vercel).

## Rendimiento del 3D

Los muebles son cajas de CSS 3D (`js/vistas/motor3d.js`). Para que no se trabe:
- La página de inicio no lleva muebles 3D; todos viven en `#catalogo`, que se arma la primera vez que se abre.
- Cada tarjeta arma su mueble cuando está por entrar a la pantalla (`alVer`), no todos al cargar.
- El sombreado de las caras se redondea y solo se escribe cuando cambia. Antes se escribía en cada cuadro y obligaba a repintar todas las caras.
- Las cajas no tienen cara de abajo, porque la cámara siempre mira desde arriba.
- Los modelos fuera de pantalla no se animan.
