# Por hacer — Bán-Tzu X KodaStudio

Lista de lo que falta, en orden de importancia. Cada punto dice **qué** hacer, **dónde** y **cómo saber que quedó**.
Nada de aquí lleva contraseñas: las credenciales se entregan por fuera del repositorio (este repo es público).

Última revisión: 22 dic 2026.

## Ya hecho

- **Catálogo real en Supabase:** migraciones `20261215000001` y `20261215000002` aplicadas. Las existencias son de referencia, no un conteo.
- **Roles por sección** (`js/modelos/permisos.js` y RLS): Administrador, Ventas, Taller, Bodega y Finanzas. Equipo permite elegir el rol y quitar el acceso.
- **ERP:** Cotizaciones, Cobros (anticipos, saldo y recibo), Materiales y proveedores, Entregas, Reportes para Excel y Alertas en Inicio.
- **Tienda:** aviso de cookies como barra delgada, titular alineado a la retícula y con sombra para el contraste, galería con más jerarquía, botón en la portada, 44 px en móvil, movimiento reducido, descripción, Open Graph y favicon.
- **Pruebas:** `npm test` cubre tienda, ERP por rol, contraseña olvidada, producción y burbujas, en escritorio y celular. Los permisos de la base se prueban en `database/pruebas/02_roles.sql`.

## 1. Urgente: base de datos (Supabase, proyecto `dglmtxbkfwjchxigmavc`)

1. **Aplicar las migraciones de roles y módulos ANTES de publicar esta versión:** `20261222000001_roles_por_seccion.sql` y, en otra ejecución, `20261222000002_permisos_y_modulos_erp.sql`.
   - Sin ellas, los módulos nuevos no guardan y solo se puede dar acceso de administrador.
   - Cómo saber que quedó: `select count(*) from bt_cotizaciones` responde 0 y en Equipo se puede asignar "Ventas".
2. **Contar y cargar las existencias reales** desde el ERP (Inventario › ajuste).
3. **Volver a correr los *advisors*** después de aplicarlas. Lo que marcaron el 22 dic en tablas `bt_` se corrige en la segunda migración. Falta encender *Leaked password protection* en Authentication (es un ajuste del panel).
4. **Auth › URL Configuration:** poner la dirección pública de la tienda como *Site URL* y agregarla en *Redirect URLs*. Sin esto el enlace de "olvidé mi contraseña" y el de confirmar correo no vuelven a la tienda.
5. **Auth › Email:** plantillas en español con el logo y remitente propio (SMTP) antes de abrir al público; el de Supabase tiene límite bajo.

## 2. Cuentas de acceso

- **Administrador del cliente:** el correo que indique el cliente (se entrega por fuera del repo). Pasos:
  1. Entrar a la tienda › usuario › "Crear cuenta" con ese correo y aceptar la política de privacidad.
  2. Confirmar el correo con el enlace que llega.
  3. Un administrador le da acceso desde el ERP › Equipo.
- **Administradores de KodaStudio (2):** mismo procedimiento. Ya hay 2 perfiles `admin` en la base: revisar que sean los correctos.
- Cómo saber que quedó: al ingresar con esa cuenta el login lleva directo a "Sistema de administración".
- Cambiar la contraseña inicial en el primer ingreso. No guardar contraseñas en el repo, en `docs/` ni en mensajes de commit.

## 3. Datos que debe dar el cliente

- **Número de WhatsApp:** ponerlo en `js/config/app.js` › `CONTACTO.whatsapp` (solo dígitos, con 502). Al ponerlo aparecen la burbuja y el enlace del menú, y "Cotizar" pasa de Messenger a WhatsApp. Mientras tanto WhatsApp está oculto.
- **Política de privacidad** (`privacidad.html`): razón social, NIT, dirección y correo; después, revisión legal.
- **Fotos reales** de cada mueble y de la fábrica en lugar de las miniaturas generadas.
- **Textos del menú:** revisar el tono con el cliente ("El taller", "La sala").

## 4. Pruebas

- Probar recuperar contraseña contra Supabase real (después del punto 1.4).
- Revisar en un teléfono de verdad; hasta ahora solo se probó en un navegador que simula 360 y 390 px.

## 5. Publicación y orden del repositorio

- Decidir dónde se publica: hoy hay `vercel.json`. El plan alterno es **AWS Amplify** (la organización de AWS solo permite la región `us-east-2`): tienda y ERP en dos apps separadas, mismo Supabase, dominios `bantzu.gt` y `erp.bantzu.gt`.
- Con el dominio definitivo, cambiar la dirección de `og:image` en `index.html`.
- Cambiar la rama por defecto de GitHub a `main` (hoy es una rama vieja `claude/beautiful-darwin-t8yq34`) y borrar las ramas `claude/*` ya fusionadas.
- Flujo de ramas: `docs/RAMAS.md` (`develop` → `main`). Mantener `develop` al día con `main`.
- La carpeta `.claude/skills` y `skills-lock.json` son de herramientas de diseño; decidir si se quedan en el repo.

## 6. Marca

- Mantener "Bán-Tzu X KodaStudio" pequeño y discreto (login, pie, ERP). No agrandarlo.
- Colores del ERP: barra `#2b1712`, acento nogal `#6e4034`, dorado `#c9ae80`, fondo `#f4efe6`. Variables en `styles/vistas/admin.css` (bloque "ERP con el diseño de De-Beny").

Punto de venta (POS): sigue fuera de alcance (ver `docs/DECISIONES.md`).
