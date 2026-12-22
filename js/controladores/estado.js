/* Controlador: estado compartido de la sesión en pantalla (usuario, carrito, producto abierto, etc.). */

export const estado={
  user:null,          // usuario con sesión, o null
  cart:[],            // líneas del carrito
  filtro:'todos',     // sección del inventario
  cur:null,           // producto abierto en la hoja: {p, wood, fab, cm}
  vm:null,            // modelo 3D de la hoja de producto
  qty:1,              // cantidad elegida en la hoja
  hm:null,            // modelo 3D de la portada
  pendingCheckout:false, // confirmar pedido después de crear cuenta
  pendingNav:null,    // ruta a abrir después de ingresar
  admMod:'resumen',   // módulo abierto del panel admin
  cotLineas:[],       // muebles de la cotización que se está armando
  rep:{tipo:'mes',anio:String(new Date().getFullYear())}, // reporte abierto
  admMes:null,admPrecio:null,        // mes elegido en Gastos (AAAA-MM); null = mes actual
};
