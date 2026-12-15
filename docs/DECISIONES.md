# Decisiones acordadas

Registro de lo conversado entre KodaStudio y el desarrollo de esta app.

## 1. Alcance

- App web para que el **comprador** conozca Bán-Tzu, explore el inventario, compre y vea el seguimiento de sus pedidos.
- **Dashboard base para el administrador** (resumen, pedidos, inventario, clientes, equipo).
- **Fuera de alcance por ahora:** POS (venta en tienda, conectado a máquinas que descuentan del inventario del ERP) y ERP. KodaStudio los desarrolla aparte y se integrarán después. En el panel admin existe solo un módulo placeholder "Pendiente de integrar".

## 2. Experiencia del comprador

1. Al entrar conoce Bán-Tzu con el **logo real arriba** (tomado de su Facebook: facebook.com/mueblesbantzugt).
2. **Menú hamburguesa** con botones (inicio, catálogo, cuenta, etc.).
3. Al bajar llega al **inventario dinámico**: carrusel donde los productos **se salen un poco del borde** de la pantalla y se ven en **3D**.
4. Las imágenes del catálogo están **estáticas**; al pasar el cursor **salen hacia el frente con efecto de relieve** y siguen al cursor.
5. Registro con correo; tiene su **dashboard de compras** (pedidos y seguimiento por estados).
6. Al vender se permiten **ciertas medidas** (ancho mínimo / base / máximo con presets) y el precio escala con la medida.

## 3. Diseño

- Colores en **café claro en todos lados** (menú hamburguesa incluido), no oscuros. Paleta sacada del logo:
  `--deep #84634a`, cacao `#8b6a4f`, chocolate `#6e4034`, tan `#c9ae80`, arena `#e9dfcf`/`#dccfba`, marfil `#f6efe6`, tinta `#2a1c18`.
- Tipografías: Cormorant Garamond (títulos; con `font-variant-numeric: lining-nums` porque su "1" antiguo parece "I"), Jost (cuerpo), Kaushan Script (acentos).
- Modelos de muebles hechos en **CSS 3D puro** (sofá, esquinero, mesa de centro, comedor, cama, ropero, escritorio, silla).

## 4. Inicio de sesión y roles

- Login con **ojito** para ver/ocultar la contraseña; el texto escrito debe verse siempre (colores de input forzados).
- **El registro público solo crea cuentas de comprador (`cliente`).**
- **Las cuentas del equipo NO se auto-registran:** las crea directamente el equipo / IT. En el panel admin, módulo **Equipo**, un administrador crea cuentas del equipo.
- Hoy todas las cuentas de equipo son rol `admin`. Roles futuros previstos: cajero, bodeguero, etc. (ver ROADMAP).

## 5. Base de datos

- **Decisión actual (última):** la base de datos se mantiene **internamente** (en el navegador, `localStorage`) por ahora. **No se crea proyecto en Supabase todavía.** Más adelante se migrará.
- Se evaluó Supabase: el proyecto existente "kodastudio" está pausado y no se tocó; no se creó ninguno nuevo.
- Plan de migración documentado en [`MIGRACION-BASE-DE-DATOS.md`](MIGRACION-BASE-DE-DATOS.md).

## 6. Limitaciones aceptadas del prototipo

- Los datos viven solo en el navegador de cada dispositivo (no se comparten entre dispositivos).
- Productos, precios, sellos y rangos de medidas son **datos de ejemplo**; faltan los reales de Bán-Tzu.
- Sin pasarela de pago.
- Las sillas del comedor se estiran con la medida.
- Las contraseñas usan PBKDF2 con sal por usuario y hay límites de intentos y sesiones que caducan, pero al vivir todo en el navegador no es seguridad real (ver SEGURIDAD.md).

## 7. Privacidad y seguridad

- Política de privacidad pública en `privacidad.html`, consentimiento obligatorio al registrarse, descarga y eliminación de datos desde el panel del comprador.
- Sin servicios de terceros (tipografías locales, sin analíticas ni cookies de rastreo).
- CSP estricta y cabeceras de seguridad para el hosting (`vercel.json`, `_headers`).
