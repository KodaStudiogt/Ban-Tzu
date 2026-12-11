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

Es un sitio estático, sin build ni dependencias:

```bash
python3 -m http.server 8123
# abrir http://localhost:8123 (usa ES modules: no funciona abriendo index.html directo con file://)
```

## Estructura

```
index.html          Shell de la app (barra, menú hamburguesa, vistas, diálogos)
css/styles.css      Estilos (paleta café claro de la marca)
js/principal.js     Punto de entrada (ES module): arranca los controladores
js/modelos/         Modelo: datos y reglas de negocio, sin tocar el DOM
  catalogo.js         Muebles, maderas, telas, estados de pedido y precio por medida
  almacen.js          Store: usuarios, sesión, pedidos, existencias, favoritos (hoy localStorage)
  carrito.js          Reglas del carrito (agregar, cantidades, totales)
js/vistas/          Vista: todo lo que pinta en pantalla
  motor3d.js          Motor 3D de muebles en CSS puro
  barra.js, inicio.js, inventario.js, producto.js, carrito.js,
  autenticacion.js, cuenta.js, admin.js   Una vista por pantalla o diálogo
  dom.js, formato.js, miniaturas.js        Utilidades de pantalla
js/controladores/   Controlador: escucha al usuario, usa el modelo y le dice a la vista qué pintar
  estado.js           Estado compartido (usuario, carrito, producto abierto…)
  navegacion.js, inicio.js, inventario.js, producto.js, carrito.js,
  autenticacion.js, cuenta.js, admin.js
assets/logo.png     Logo real de Bán-Tzu (fondo transparente)
docs/               Documentación (ver abajo)
```

## Documentación

- [`docs/DECISIONES.md`](docs/DECISIONES.md): todo lo acordado con el cliente/equipo y por qué.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está construida la app hoy.
- [`docs/MIGRACION-BASE-DE-DATOS.md`](docs/MIGRACION-BASE-DE-DATOS.md): cómo migrar de localStorage a una base de datos real (Supabase u otra).
- [`docs/RAMAS.md`](docs/RAMAS.md): ramas por tipo y flujo de trabajo.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): pendientes y siguientes pasos.

## Cuentas de demostración (solo localStorage)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@ban-tzu.gt` | `Admin123` |

Son datos de demo: **deben eliminarse antes de producción**.
