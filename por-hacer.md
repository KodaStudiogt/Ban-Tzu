# Por hacer — Bán-Tzu X KodaStudio

Lista de lo que falta, en orden de importancia. Cada punto dice **qué** hacer, **dónde** y **cómo saber que quedó**.
Nada de aquí lleva contraseñas: las credenciales se entregan por fuera del repositorio (este repo es público).

Última revisión: 22 dic 2026.

## Ya hecho en este cambio (para tenerlo claro)

- Menú hamburguesa nuevo (panel crema, franja con los colores del logo, enlaces numerados). Sin "Así lo vives".
- Barra superior con solo dos enlaces: "01 La sala" y "02 El taller". Sin efecto de letras con ola; "Cotizar" fijo con elevación suave al pasar el cursor.
- Burbujas fijas de WhatsApp y Messenger abajo a la izquierda (se ocultan dentro del ERP).
- **Un solo inicio de sesión** para todos, con ojito, aviso de Bloq Mayús, "Recordar mi correo" y "¿Olvidaste tu contraseña?". Según la cuenta lleva a la tienda o al ERP.
- ERP con el diseño de De-Beny (Koda Suite) en la paleta de Bán-Tzu: barra oscura, módulos en pestañas, tarjetas, tablas, etiquetas. Módulo nuevo **Producción** (tablero por estado del pedido).
- Marca discreta "Bán-Tzu X KodaStudio" en el login, el pie de la tienda y el pie del ERP.

## 1. Urgente: base de datos (Supabase)

La tienda usa el proyecto `dglmtxbkfwjchxigmavc` (ver `js/config/entorno.js`). Quien sea dueño de ese proyecto debe hacer esto; desde la herramienta de Claude no se pudo, porque solo ve el proyecto `kodastudio` (pausado) y no ese.

1. **Aplicar las migraciones del catálogo real.** La base todavía tiene el catálogo de demostración (`aldea`, `ceiba`, `volcan`, `roble`…). Faltan `database/migraciones/20261215000001_categorias_catalogo_real.sql` y `20261215000002_catalogo_real.sql`.
   - Síntoma hoy: todos los muebles de "La sala" dicen **Agotado** y no se pueden comprar, porque las existencias están ligadas a los productos viejos.
   - Cómo saber que quedó: `select id from bt_productos` devuelve `zambra, kala, toliman, soloma, tocador, santaelena, mabel, galicia` y la sala muestra "Disponible".
2. **Cargar existencias reales** de cada mueble desde el ERP (Inventario) o con una semilla propia.
3. **Correr los *advisors* de seguridad y rendimiento** de Supabase y corregir lo que marquen.
4. **Auth › URL Configuration:** poner la dirección pública de la tienda como *Site URL* y agregarla en *Redirect URLs*. Sin esto el enlace de "olvidé mi contraseña" y el de confirmar correo no vuelven a la tienda.
5. **Auth › Email:** revisar la plantilla de correos (en español, con el logo) y pasar a un remitente propio (SMTP) antes de abrir al público; el remitente por defecto de Supabase tiene límite bajo.

## 2. Cuentas de acceso

- **Administrador del cliente:** el correo que indique el cliente (se entrega por fuera del repo). Pasos (la contraseña se la entrega KodaStudio al cliente por un canal privado):
  1. Entrar a la tienda › usuario › "Crear cuenta" con ese correo y aceptar la política de privacidad.
  2. Confirmar el correo con el enlace que llega.
  3. En el SQL Editor de Supabase: `select bt_cambiar_rol('CORREO_DEL_CLIENTE','admin');` (si da error de permisos, `update bt_perfiles set rol='admin' where correo='CORREO_DEL_CLIENTE';`).
- **Administradores de KodaStudio (2):** mismo procedimiento con sus correos.
- Cómo saber que quedó: al ingresar con esa cuenta el login lleva directo a "Sistema de administración".
- Cambiar la contraseña inicial en el primer ingreso. No guardar contraseñas en el repo, en `docs/` ni en mensajes de commit.

## 3. Empleados por sección (roles)

Hoy solo existe "Administrador" (ve todo). Con más empleados se necesita separar por sección.

Roles propuestos:

- **Administrador:** todo, incluido Equipo.
- **Ventas:** Pedidos y Clientes.
- **Taller:** Producción e Inventario (sin precios).
- **Bodega:** Inventario.
- **Finanzas:** Inicio y Finanzas.

Trabajo:

1. Migración nueva (nunca editar una aplicada): ampliar el tipo de rol de `bt_perfiles` y las políticas RLS para que cada rol lea y escriba solo sus tablas. La seguridad real vive en la base; ocultar pestañas no basta.
2. `js/vistas/admin.js`: mostrar en `MODULOS` solo los módulos que el rol puede ver, y `js/controladores/navegacion.js`: dejar de usar `esAdmin()` y usar permisos por módulo.
3. Módulo Equipo: elegir el rol al dar acceso (hoy solo "Administrador" o "Cliente") y poder quitarlo.
4. Pruebas en `database/pruebas/01_seguridad.sql`: cada rol solo ve lo suyo.

## 4. ERP: módulos que faltan para una mueblería

Ya hay: Inicio, Producción, Pedidos, Inventario, Finanzas (gastos), Clientes, Equipo. Falta, en este orden:

1. **Cotizaciones.** Hoy se cotiza por Messenger y se pierde. Registrar cliente, muebles, medidas, precio, vigencia y estado (enviada, aceptada, vencida); convertir en pedido con un clic.
2. **Anticipos y saldos por cobrar.** En muebles a medida se cobra un anticipo. Pagos por pedido (efectivo, transferencia, tarjeta), saldo pendiente y recibo.
3. **Materia prima y proveedores.** Melamina, MDF, herrajes, vidrio y espejo: existencias, mínimo, proveedor y costo; compras que suman al inventario y a Finanzas.
4. **Entregas e instalación.** Fecha, dirección, responsable y estado; aviso al cliente.
5. **Reportes** exportables a Excel (ventas por mes, por mueble, por vendedor; utilidad).
6. **Alertas** en Inicio: stock bajo, pedidos atrasados, saldos vencidos.
7. **Punto de venta (POS):** sigue fuera de alcance (ver `docs/DECISIONES.md`).

Cada módulo nuevo lleva su tabla `bt_*` con RLS, su migración, su vista y su controlador (estructura MVC de `docs/ARQUITECTURA.md`).

## 5. Diseño de la tienda (para el diseñador)

Prioridad alta:

- **Aviso de cookies tapa la portada.** Hacerlo una barra pequeña abajo, o que se cierre solo; hoy tapa el pie "Fabricamos…" y "Baja para explorar".
- **Portada:** el titular "Lujo y comodidad / hechos a tu medida" choca con las líneas de la retícula; alinear con la cuadrícula. Revisar contraste del texto blanco sobre la foto.
- **WhatsApp:** el repositorio no tiene el número del negocio. Poner el número real (con código 502) en las burbujas, el menú y los botones "Cotizar": `https://wa.me/502XXXXXXXX?text=...`. Hoy abre WhatsApp sin destinatario.
- **Revisión en celular.** No se revisó el diseño nuevo en pantallas de 360–430 px: menú, login, burbujas y que el aviso de cookies no choque con las burbujas.
- **Galería "Los más elegidos":** titular chico arriba a la izquierda, mucho vacío al centro y los datos lejos del mueble; mejorar la jerarquía.

Prioridad media:

- Fotos reales de cada mueble y de la fábrica en lugar de las miniaturas generadas.
- Un CTA claro en cada pantalla (Cotizar por WhatsApp / Messenger).
- Tamaños táctiles mínimos de 44 px en móvil.
- `prefers-reduced-motion`: revisar que las secuencias del scroll y la galería se detengan.
- Título, descripción y vista previa (Open Graph) para compartir en WhatsApp y Facebook; favicon.
- Completar la **Política de privacidad** (razón social, NIT, dirección, correo) y pasar revisión legal (`docs/ROADMAP.md`).
- Textos del menú: revisar ortografía y tono con el cliente ("El taller", "La sala").

## 6. Pruebas y calidad

- Instalar el navegador de Playwright (`npx playwright install chromium`) y correr `npm test`. En este cambio solo se corrió `npm run check` (sintaxis) y se verificó a mano en el navegador.
- Agregar pruebas end-to-end para: login único (cliente va a la tienda, administrador al ERP), olvidé mi contraseña, Producción (cambiar estado) y burbujas.
- Probar el flujo de recuperar contraseña contra Supabase real.

## 7. Publicación y orden del repositorio

- Decidir dónde se publica: hoy hay `vercel.json`. El plan alterno es **AWS Amplify** (la organización de AWS solo permite la región `us-east-2`). Ver el plan: tienda y ERP en dos apps separadas, mismo Supabase, dominios `bantzu.gt` y `erp.bantzu.gt`.
- Cambiar la rama por defecto de GitHub a `main` (hoy es una rama vieja `claude/beautiful-darwin-t8yq34`) y borrar las ramas `claude/*` ya fusionadas.
- Flujo de ramas: `docs/RAMAS.md` (`develop` → `main`). Mantener `develop` al día con `main`.
- La carpeta `.claude/skills` y `skills-lock.json` son de herramientas de diseño; decidir si se quedan en el repo.

## 8. Marca

- Mantener "Bán-Tzu X KodaStudio" pequeño y discreto (login, pie, ERP). No agrandarlo.
- Colores del ERP: barra `#2b1712`, acento nogal `#6e4034`, dorado `#c9ae80`, fondo `#f4efe6`. Variables en `styles/vistas/admin.css` (bloque "ERP con el diseño de De-Beny").
