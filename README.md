# Bán-Tzu — Tienda en línea + ERP

Aplicación web para **Muebles Bán-Tzu** (Guatemala), desarrollada por **KodaStudio**.
Al ingresar, el **cliente** ve la tienda en línea (catálogo 3D, carrito, sus pedidos) y el **administrador** entra al **ERP**
(resumen de ventas y gastos, inventario con movimientos, gastos, pedidos, clientes y equipo).
Usuarios y datos viven en **Supabase** (ver [`docs/MIGRACION-BASE-DE-DATOS.md`](docs/MIGRACION-BASE-DE-DATOS.md)). El punto de venta se integrará después.

## Ramas

| Rama | Uso |
|---|---|
| `main` | Versión publicada o lista para el cliente. |
| `develop` | Rama de trabajo del equipo; aquí llegan los PR. |
| `feature/`, `fix/`, `hotfix/`, `refactor/`, `style/`, `docs/`, `chore/`, `release/` | Una rama por cambio, según su tipo. |

Detalle y pasos en [`docs/RAMAS.md`](docs/RAMAS.md).

## Cómo correrlo

Es un sitio estático, sin build:

```bash
npm run dev        # o: python3 -m http.server 8123
# abrir http://localhost:8123 (usa ES modules: no funciona abriendo index.html con file://)
npm install && npm test   # pruebas de punta a punta y de rendimiento con Playwright
npm run rendimiento       # solo las de rendimiento (CPU con la página quieta, fluidez al bajar)
npm run miniaturas        # regenera las imágenes de los muebles de la sala (assets/img/muebles)
npm run secuencias        # regenera los cuadros de la portada (assets/secuencias)
```

**Rendimiento.** Cada mueble 3D son cientos de caras que el navegador dibuja una por una. Por eso:
- las tarjetas de "Nuestra sala" muestran una imagen fija del mueble y montan el 3D solo al pasar el mouse;
- el ciclo de animación del motor 3D se duerme cuando nada se mueve, y ningún mueble gira solo;
- las secciones fuera de pantalla no se dibujan (`content-visibility`).

Si cambias un mueble o agregas uno nuevo, corre `npm run miniaturas`. Mientras falte su imagen, la tarjeta usa el 3D.

La portada no monta 3D: recorre secuencias de 72 imágenes por mueble al ritmo del scroll (se arma, da la vuelta, abre y cierra sus puertas y se desarma). Los muebles de la portada están en `PORTADA` de `js/vistas/vitrina.js`; si cambias uno, corre `npm run secuencias`.

## Estructura

```
index.html            Estructura de la página (barra, menú, vistas y diálogos)
privacidad.html       Política de privacidad (enlazada desde el pie, el menú y el registro)
_headers, robots.txt  Cabeceras de seguridad para Netlify/Cloudflare y reglas para buscadores
assets/img/           Imágenes (logo)
styles/               Estilos
  base/                 variables.css (paleta, fuentes) y reset.css
  componentes/          botones, barra, menú, diálogos, escena 3D
  vistas/               inicio (la empresa), catalogo, cuenta (comprador), admin
                        index.html las enlaza con <link> en orden de cascada
js/
  principal.js          Punto de entrada: arranca los controladores
  config/               app.js (constantes y reglas ajustables) y entorno.js (local o Supabase; solo valores públicos)
  datos/                demo.js: usuarios, pedidos y gastos de demostración (solo modo local)
  modelos/              Modelo: catalogo.js, carrito.js, validaciones.js y almacen.js, que elige
                        almacen-supabase.js o almacen-local.js (misma API). No tocan el DOM
  vistas/               Vista: una por pantalla o diálogo + motor3d.js y utilidades de pantalla
  controladores/        Controlador: eventos, navegación y estado compartido
database/             Esquema SQL de Supabase (tablas bt_*): migraciones/, semillas/, pruebas/ (aplicado)
tests/                servidor.mjs, revisar-sintaxis.mjs y e2e/tienda.mjs
docs/                 Documentación
.github/              Pruebas automáticas en cada PR y plantilla de PR
vercel.json           Cabeceras y URLs limpias para Vercel
```

## Documentación

- [`docs/DECISIONES.md`](docs/DECISIONES.md): todo lo acordado con el cliente/equipo y por qué.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está construida la app hoy.
- [`docs/MIGRACION-BASE-DE-DATOS.md`](docs/MIGRACION-BASE-DE-DATOS.md): dónde está la base en Supabase, roles y ajustes de Auth.
- [`database/README.md`](database/README.md): tablas, seguridad y cómo aplicar el esquema.
- [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md): capas de seguridad, privacidad y optimizaciones de rendimiento.
- [`docs/RAMAS.md`](docs/RAMAS.md): ramas por tipo y flujo de trabajo.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): pendientes y siguientes pasos.

## Cuentas

- **Publicado (Supabase):** cada quien crea su cuenta en la tienda. El primer administrador se marca a mano en `bt_perfiles`;
  después los administradores dan acceso desde **Equipo**.
- **Modo local (pruebas):** `admin@ban-tzu.gt` / `Admin123`. Solo existe en el navegador cuando `js/config/entorno.js` usa `modo:'local'`.
