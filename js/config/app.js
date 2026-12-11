/* Configuración de la app: constantes que se usan en varias capas.
   Cambiar un valor aquí lo cambia en toda la app. Nada de secretos en este archivo. */

export const APP={
  nombre:'Muebles Bán-Tzu',
  idioma:'es-GT',          // formato de fechas y números
  moneda:'Q',              // quetzales
};

/* Claves del almacenamiento local (localStorage). Desaparecen al migrar a base de datos. */
export const CLAVES={
  usuarios:'bt_users',
  sesion:'bt_session',
  pedidos:'bt_orders',
  existencias:'bt_stock',
  carrito:'bt_cart',
  favoritos:'bt_fav_',     // + correo del usuario
};

/* Rutas por hash. */
export const RUTAS={inicio:'inicio',catalogo:'catalogo',cuenta:'cuenta',admin:'admin'};

/* Reglas de negocio ajustables. */
export const REGLAS={
  stockBajo:3,             // a partir de aquí se muestra "Quedan N" y aparece en "Por reponer"
  largoMinContrasena:6,
  prefijoPedido:'BT-',
  primerPedido:1001,
};

/* Interfaz. */
export const UI={duracionAviso:2800}; // ms que se ve el aviso flotante
