/* Configuración de la app: constantes que se usan en varias capas.
   Cambiar un valor aquí lo cambia en toda la app. Nada de secretos en este archivo. */

export const APP={
  nombre:'Muebles Bán-Tzu',
  idioma:'es-GT',          // formato de fechas y números
  moneda:'Q',              // quetzales
};

/* Claves del almacenamiento local (localStorage) del modo local. En modo supabase solo se usa la del carrito. */
export const CLAVES={
  usuarios:'bt_users',
  sesion:'bt_session',
  pedidos:'bt_orders',
  existencias:'bt_stock',
  carrito:'bt_cart',
  favoritos:'bt_fav_',     // + correo del usuario
  gastos:'bt_gastos',
  movimientos:'bt_movs',
  precios:'bt_precios',     // precios cambiados desde el ERP (modo local)
  cambiosPrecio:'bt_cambios_precio',
  cotizaciones:'bt_cotizaciones',pagos:'bt_pagos',proveedores:'bt_proveedores',materiales:'bt_materiales',movsMaterial:'bt_movs_material',entregas:'bt_entregas',
};

/* Rutas por hash. */
export const RUTAS={inicio:'inicio',catalogo:'catalogo',fabrica:'fabrica',cuenta:'cuenta',admin:'admin'};
/* Cada ruta pública abre su propia página (vista). */
export const PAGINAS={catalogo:'sala',fabrica:'fabrica'};

/* Reglas de negocio ajustables. */
export const REGLAS={
  stockBajo:3,             // a partir de aquí se muestra "Quedan N" y aparece en "Por reponer"
  largoMinContrasena:8,
  prefijoPedido:'BT-',
  primerPedido:1001,
  diasAtraso:21,           // un pedido sin terminar después de estos días sale en las alertas
  diasVigencia:15,         // vigencia que se propone al cotizar o renovar
};

/* Contacto. whatsapp: el número real del negocio, con código de país y sin espacios (ejemplo: '50255550000').
   Mientras esté vacío no se muestra WhatsApp en la tienda (abriría un chat sin destinatario) y todo va a Messenger. */
export const CONTACTO={
  whatsapp:'',
  messenger:'https://m.me/mueblesbantzugt',
  saludo:'Hola Bán-Tzu, quiero cotizar un mueble',
};
export const TELEFONO_PAIS='502';

/* Interfaz. */
export const UI={duracionAviso:2800}; // ms que se ve el aviso flotante

/* ERP: categorías de gastos y tipos de movimiento de inventario (mismos valores que la base de datos). */
export const CATEGORIAS_GASTO={
  materia_prima:'Materia prima',mano_de_obra:'Mano de obra',servicios:'Servicios (luz, agua, internet)',alquiler:'Alquiler',
  transporte:'Transporte y entregas',publicidad:'Publicidad',mantenimiento:'Mantenimiento',otros:'Otros',
};
export const TIPOS_MOVIMIENTO={entrada:'Entrada',salida:'Salida',ajuste:'Ajuste (conteo físico)',venta:'Venta'};

/* ERP: cobros, materiales y entregas (mismos valores que la base de datos). */
export const METODOS_PAGO={efectivo:'Efectivo',transferencia:'Transferencia',tarjeta:'Tarjeta'};
export const CATEGORIAS_MATERIAL={melamina:'Melamina',mdf:'MDF',herrajes:'Herrajes',vidrio_espejo:'Vidrio y espejo',otros:'Otros'};
export const TIPOS_MATERIAL={compra:'Compra',salida:'Usado en el taller',ajuste:'Ajuste (conteo físico)'};
export const ESTADOS_ENTREGA={programada:'Programada',en_ruta:'En ruta',entregada:'Entregada'};
