# Ramas y flujo de trabajo

## Ramas permanentes

| Rama | Para qué | Quién fusiona |
|---|---|---|
| `main` | Lo que está publicado o listo para publicar al cliente. Solo recibe fusiones desde `develop` (o un `hotfix/`). | El responsable del proyecto. |
| `develop` | Rama de trabajo del equipo. Aquí se juntan todas las ramas de tipo. | Quien abre el PR, con la revisión aprobada. |

`claude/beautiful-darwin-t8yq34` es la rama donde se construyó la primera versión; queda como historial y hoy es la rama por defecto en GitHub. Se recomienda cambiar la rama por defecto a `develop` (GitHub › Settings › Branches) y luego borrarla.

## Ramas por tipo

Cada cambio se hace en su propia rama, que sale de `develop` y vuelve a `develop` por Pull Request. El nombre es `tipo/descripcion-corta`, en minúsculas y con guiones.

| Tipo | Cuándo se usa | Ejemplo |
|---|---|---|
| `feature/` | Una función nueva para el comprador o el panel. | `feature/pago-con-tarjeta` |
| `fix/` | Corregir un error encontrado en `develop`. | `fix/existencias-negativas` |
| `hotfix/` | Error urgente en lo publicado. Sale de `main` y se fusiona a `main` y a `develop`. | `hotfix/carrito-no-abre` |
| `refactor/` | Reordenar código sin cambiar lo que ve el usuario. | `refactor/estructura-mvc` |
| `style/` | Cambios visuales (colores, espacios, tipografía). | `style/tarjetas-inventario` |
| `docs/` | Solo documentación. | `docs/guia-de-despliegue` |
| `chore/` | Configuración, despliegue, dependencias. | `chore/vercel-cabeceras` |
| `release/` | Preparar una versión antes de pasar a `main`. | `release/v1.0` |

## Pasos

```bash
git switch develop && git pull
git switch -c feature/mi-cambio
# ... trabajar, con commits pequeños
git push -u origin feature/mi-cambio
# abrir el PR hacia develop
```

Para publicar: PR de `develop` hacia `main`.

## Commits

Mensaje corto en imperativo que diga qué cambia, con el mismo prefijo del tipo cuando ayude: `feat: favoritos en el panel`, `fix: existencias al confirmar pedido`, `refactor: separar vistas del carrito`.
