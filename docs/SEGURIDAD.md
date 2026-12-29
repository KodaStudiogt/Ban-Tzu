# Seguridad, privacidad y rendimiento

> **Nota (diciembre 2026):** este documento se escribió cuando los datos vivían en `localStorage` (`js/store.js`, `js/app.js`). Hoy el código está en módulos (`js/modelos/`, `js/vistas/`, `js/controladores/`) y las cuentas, contraseñas, sesiones y permisos los resuelve **Supabase** (Auth + RLS), así que las filas sobre PBKDF2, bloqueo de intentos y sesiones locales ya no aplican. Siguen vigentes: la CSP y demás cabeceras (`vercel.json`, `_headers`, `<meta>` de `index.html`), tipografías propias, `maxlength`, escape de salida, aviso de almacenamiento y la página de privacidad. La CSP permite además el proyecto de Supabase de la tienda y los iframes de Facebook e Instagram; ningún script externo (29 dic 2026).


## Capas de seguridad

| Capa | Dónde | Qué hace |
|---|---|---|
| Política de seguridad de contenido (CSP) | `<meta>` en `index.html` y `privacidad.html`; cabecera en `vercel.json` / `_headers` | Solo se ejecuta JS propio (`script-src 'self'`), sin scripts en línea ni de terceros. Bloquea `<object>`, iframes, workers y envío de formularios a otros sitios. `frame-ancestors 'none'` (solo cabecera) impide que la app se incruste en otra página (clickjacking). |
| Cabeceras HTTP | `vercel.json` (Vercel) y `_headers` (Netlify / Cloudflare Pages) | HSTS (1 año), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (sin cámara, micrófono, ubicación, pagos…), `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`. |
| Sin terceros | Tipografías en `assets/fonts/` | No hay peticiones a Google Fonts ni a ningún otro dominio: menos superficie de ataque y nada de datos del visitante a terceros. |
| Contraseñas | `js/store.js` | PBKDF2-SHA256, 210 000 iteraciones, sal aleatoria de 16 bytes por usuario, comparación en tiempo constante. Los hashes del formato anterior (SHA-256) se migran solos al ingresar. Mínimo 8 caracteres con letras y números. |
| Ingreso | `js/store.js` | Bloqueo de 5 min tras 5 intentos fallidos por correo. Mismo mensaje y mismo trabajo exista o no la cuenta (no se revela qué correos están registrados). |
| Sesiones | `js/store.js`, `js/app.js` | Caducan: 7 días comprador, 8 h equipo. El panel del equipo se cierra tras 30 min sin actividad. Se revisa la sesión antes de cada acción sensible y al volver a la pestaña; si se cierra sesión en otra pestaña, esta se actualiza. |
| Autorización | `js/store.js` | `users()`, `orders()`, `setStatus()`, `setStock()` y `createTeam()` exigen sesión de administrador. El registro público siempre crea `cliente`. |
| Validación de pedidos | `Store.place()` | El precio se recalcula con el catálogo (no se confía en el carrito guardado), la medida se limita al rango permitido, madera y tela deben existir y la cantidad no puede superar el stock. |
| Validación de entradas | `js/store.js` + atributos `maxlength`/`minlength` | Longitudes máximas, formato de correo y teléfono, se eliminan caracteres de control. |
| Salida segura (XSS) | `js/app.js` | Todo dato que llega del almacenamiento se escapa con `esc()` antes de insertarse en HTML. |
| Doble envío | `busy()` en `js/app.js` | Desactiva el botón mientras se procesa el formulario. |
| Enlaces externos | `rel="noopener noreferrer"` | La página abierta no puede controlar la pestaña original ni recibe la URL de origen. |

### Límite importante

Mientras los datos vivan en `localStorage`, **cualquier control en el navegador se puede saltar** (quien abra las herramientas de desarrollador puede editar sus propios datos). Estas capas endurecen la maqueta y dejan escritas las reglas, pero la seguridad real llega con el backend: Supabase Auth + Row Level Security, precios y stock validados en el servidor y cuentas del equipo creadas con la clave de servicio (ver `MIGRACION-BASE-DE-DATOS.md`). Al migrar, cambiar `connect-src 'self'` en la CSP por `connect-src 'self' https://<proyecto>.supabase.co`.

## Privacidad

- **`privacidad.html`**: Política de privacidad (responsable, datos, finalidad, terceros, almacenamiento/cookies, conservación, derechos, seguridad, menores, cambios). Los datos entre corchetes `[ ... ]` (razón social, NIT, dirección, correo) los debe completar Bán-Tzu, y el texto final lo debe revisar un abogado guatemalteco.
- **Consentimiento**: el registro exige aceptar la política; se guarda la versión (`PRIVACY_VERSION`) y la fecha en el usuario.
- **Derechos del titular**: en *Mis compras → Mis datos* el comprador puede **descargar sus datos** (JSON) y **eliminar su cuenta** (pide la contraseña; los pedidos entregados se conservan anonimizados; no se permite con pedidos en proceso).
- **Aviso de almacenamiento**: al primer ingreso se informa que solo se usa almacenamiento necesario, sin cookies de rastreo.
- **Minimización**: no se usan analíticas ni servicios de terceros.

## Rendimiento (fluidez)

- **Animación 3D bajo demanda**: el bucle `requestAnimationFrame` se detiene cuando ningún mueble visible se mueve y se reactiva con `wake3d()` ante cualquier interacción. Antes corría 60 veces por segundo siempre; ahora baja a 0 cuando no hay nada que animar (menos CPU y batería en celulares).
- **Sombreado con menos recálculos**: las variables de sombreado se redondean y solo se escriben si cambian, evitando recalcular el estilo de todas las caras del mueble en cada frame.
- `resize` con *debounce*; eventos de puntero `passive`.
- **Logo** optimizado: 196 KB → 28 KB (paleta de 256 colores, misma apariencia) con `width`/`height` para evitar saltos de diseño, `fetchpriority="high"` en la portada y `loading="lazy"` en el menú y pie.
- **Tipografías** locales con `preload` y `font-display: swap` (antes 2 dominios externos y una hoja CSS bloqueante).
- Scripts con `defer`; `content-visibility: auto` en secciones bajo el pliegue.
- Caché larga para tipografías (`immutable`) y de 7 días para imágenes en el hosting.
