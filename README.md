# Bán-Tzu — App del consumidor + dashboard base

Aplicación web para **Muebles Bán-Tzu** (Guatemala), desarrollada por **KodaStudio**.
Es la parte visual que ve el comprador, más un dashboard base para el administrador.
El **POS (punto de venta)** y el **ERP** se desarrollan por separado y se integrarán después; **no forman parte de este repositorio por ahora**.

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
npm install && npm test   # pruebas de punta a punta con Playwright
```

## Estructura

```
index.html            Estructura de la página (barra, menú, vistas y diálogos)
assets/img/           Imágenes (logo)
styles/               Estilos
  base/                 variables.css (paleta, fuentes) y reset.css
  componentes/          botones, barra, menú, diálogos, escena 3D
  vistas/               inicio (la empresa), catalogo, cuenta (comprador), admin
                        index.html las enlaza con <link> en orden de cascada
js/
  principal.js          Punto de entrada: arranca los controladores
  config/               app.js (constantes y reglas ajustables) y entorno.js (local o Supabase; solo valores públicos)
  datos/                demo.js: usuarios y pedidos de demostración
  modelos/              Modelo: catalogo.js, almacen.js (Store), carrito.js. No tocan el DOM
  vistas/               Vista: una por pantalla o diálogo + motor3d.js y utilidades de pantalla
  controladores/        Controlador: eventos, navegación y estado compartido
database/             Esquema SQL para Supabase: migraciones/, semillas/, pruebas/ (aún no aplicado)
tests/                servidor.mjs, revisar-sintaxis.mjs y e2e/tienda.mjs
docs/                 Documentación
.github/              Pruebas automáticas en cada PR y plantilla de PR
vercel.json           Cabeceras y URLs limpias para Vercel
```

## Documentación

- [`docs/DECISIONES.md`](docs/DECISIONES.md): todo lo acordado con el cliente/equipo y por qué.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está construida la app hoy.
- [`docs/MIGRACION-BASE-DE-DATOS.md`](docs/MIGRACION-BASE-DE-DATOS.md): cómo migrar de localStorage a una base de datos real (Supabase u otra).
- [`database/README.md`](database/README.md): tablas, seguridad y cómo aplicar el esquema.
- [`docs/RAMAS.md`](docs/RAMAS.md): ramas por tipo y flujo de trabajo.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): pendientes y siguientes pasos.

## Cuentas de demostración (solo localStorage)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@ban-tzu.gt` | `Admin123` |

Son datos de demo: **deben eliminarse antes de producción**.
