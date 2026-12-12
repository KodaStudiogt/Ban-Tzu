# Bán-Tzu — App del consumidor + dashboard base

Aplicación web para **Muebles Bán-Tzu** (Guatemala), desarrollada por **KodaStudio**.
Es la parte visual que ve el comprador, más un dashboard base para el administrador.
El **POS (punto de venta)** y el **ERP** se desarrollan por separado y se integrarán después; **no forman parte de este repositorio por ahora**.

## Ramas

| Rama | Uso |
|---|---|
| `develop` | Rama de trabajo principal del equipo. |
| `claude/beautiful-darwin-t8yq34` | Rama donde se construyó la primera versión (mismo contenido que `develop` al crearse). |

## Cómo correrlo

Es un sitio estático, sin build ni dependencias:

```bash
python3 -m http.server 8123
# abrir http://localhost:8123
```

## Estructura

```
index.html          Shell de la app (barra, menú hamburguesa, vistas, diálogos)
privacidad.html     Política de privacidad
css/styles.css      Estilos (paleta café claro de la marca)
js/models3d.js      Motor 3D de muebles en CSS puro
js/store.js         Catálogo + "base de datos" (hoy localStorage)
js/app.js           Lógica de UI: rutas, catálogo, carrito, cuentas, panel admin
assets/logo.png     Logo real de Bán-Tzu (fondo transparente, optimizado)
assets/fonts/       Tipografías alojadas localmente (SIL OFL)
vercel.json         Cabeceras de seguridad y caché para Vercel
_headers            Lo mismo para Netlify / Cloudflare Pages
docs/               Documentación (ver abajo)
```

## Documentación

- [`docs/DECISIONES.md`](docs/DECISIONES.md): todo lo acordado con el cliente/equipo y por qué.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está construida la app hoy.
- [`docs/MIGRACION-BASE-DE-DATOS.md`](docs/MIGRACION-BASE-DE-DATOS.md): cómo migrar de localStorage a una base de datos real (Supabase u otra).
- [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md): capas de seguridad, privacidad y optimizaciones de rendimiento.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): pendientes y siguientes pasos.

## Cuentas de demostración (solo localStorage)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@ban-tzu.gt` | `Admin123` |

Son datos de demo: **deben eliminarse antes de producción**.
