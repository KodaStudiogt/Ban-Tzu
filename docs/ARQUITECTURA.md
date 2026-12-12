# Arquitectura actual

Sitio **estático** sin build: HTML + CSS + JavaScript plano. Orden de carga: `models3d.js` → `store.js` → `app.js`.

## Capas

- **`js/models3d.js`** — motor 3D en CSS. Cada mueble se arma con cajas de 6 caras (`transform-style: preserve-3d`); JS rota por frame (bucle bajo demanda: se detiene si nada se mueve; despertarlo con `wake3d()` tras cambiar el estado de un modelo) y sombrea caras con variables CSS (`--pf/--pk/--pr/--pl`). Un `IntersectionObserver` anima solo los modelos visibles. Modo `relief:true`: estático en reposo; al hover `pop` va de 0→1 (`translate3d(0,-16px,110px)`) y sigue al cursor. Nunca animar `opacity` en elementos 3D (aplana el 3D).
- **`js/store.js`** — catálogo (`WOODS`, `FABS`, `CATS`, `STEPS`, `P`) y objeto `Store` (API de datos). **Es la frontera de datos:** la UI solo habla con `Store`.
- **`js/app.js`** — router por hash (`#inicio`, `#cuenta`, `#admin`; nombres planos), hero, carrusel de inventario, hoja de producto, carrito, auth, cuenta del comprador, panel admin.

## API de `Store` (contrato a respetar al migrar)

| Método | Descripción |
|---|---|
| `init()` | Siembra datos de demo si está vacío. |
| `register({name,email,phone,pass,consent})` | Crea usuario, **siempre** `role:'cliente'`. Exige aceptar la política de privacidad. |
| `createTeam({name,email,pass})` | Crea usuario `role:'admin'` sin cambiar la sesión actual (solo admin). |
| `login(email,pass)` / `logout()` | Sesión. |
| `orders()` / `mine()` | Todos los pedidos (admin) / pedidos del usuario. |
| `place(user,cart)` | Devuelve `{order}` o `{error}`. Recalcula precios con el catálogo y valida medida, materiales y stock. |
| `setStatus(id,status)` | Cambia estado: `Recibido → En fabricación → Listo para entrega → Entregado`. |
| `stock()` / `setStock()` | Inventario. |
| `favs()` / `toggleFav()` | Favoritos. |
| `cart()` / `setCart()` | Carrito. |
| `exportMine()` | Copia de los datos del usuario en sesión (sin hash). |
| `deleteAccount(pass)` | Elimina la cuenta del comprador y anonimiza sus pedidos entregados. |

`users()`, `orders()`, `setStatus()`, `setStock()` y `createTeam()` solo responden con sesión de administrador. Ver [`SEGURIDAD.md`](SEGURIDAD.md).

## Medidas y precio

`p.sz = [min, base, max, etiqueta, [[preset, cm], ...]]`; `unitPrice(p, cm) = round(p.p * cm / base / 10) * 10`. En 3D la medida se aplica con `scale3d(sx,1,1)`.

## Restricciones de despliegue

- Si se publica como artifact de claude.ai, el CSP **bloquea fetch/XHR/WebSocket a otros hosts**: ahí solo funciona la versión localStorage. Una versión conectada a base de datos requiere hosting propio (p. ej. Vercel).
