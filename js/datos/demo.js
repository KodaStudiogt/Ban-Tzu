/* Datos de demostración que se siembran en el navegador la primera vez.
   SOLO para la maqueta: se borran al conectar la base de datos real (ver database/seeds/ para la versión SQL).
   dias = hace cuántos días se creó el registro. */

export const USUARIOS_DEMO=[
  {name:'Administración Ban-Tzu',email:'admin@ban-tzu.gt',phone:'',role:'admin',pass:'Admin123',dias:60},
  {name:'Lucía Hernández',email:'lucia@correo.com',phone:'5555 1010',role:'cliente',pass:null,dias:20},
  {name:'Pedro Castillo',email:'pedro@correo.com',phone:'5555 2020',role:'cliente',pass:null,dias:12},
  {name:'Sofía Ajú',email:'sofia@correo.com',phone:'5555 3030',role:'cliente',pass:null,dias:5},
];

/* items: [id del mueble, cantidad] */
export const PEDIDOS_DEMO=[
  {id:'BT-1001',email:'lucia@correo.com',name:'Lucía Hernández',phone:'5555 1010',items:[['kala',1]],total:5300,status:3,dias:6},
  {id:'BT-1002',email:'pedro@correo.com',name:'Pedro Castillo',phone:'5555 2020',items:[['mabel',1]],total:3175,status:1,dias:3},
  {id:'BT-1003',email:'sofia@correo.com',name:'Sofía Ajú',phone:'5555 3030',items:[['zambra',1],['tocador',1]],total:12500,status:0,dias:1},
];

/* Gastos de ejemplo para el ERP (solo modo local). dias = hace cuántos días. */
export const GASTOS_DEMO=[
  {categoria:'materia_prima',descripcion:'Madera de cedro (2 m³)',proveedor:'Maderas del Norte',monto:6800,dias:9},
  {categoria:'mano_de_obra',descripcion:'Pago quincenal del taller',proveedor:'',monto:5400,dias:6},
  {categoria:'servicios',descripcion:'Luz del taller',proveedor:'EEGSA',monto:950,dias:4},
  {categoria:'transporte',descripcion:'Flete de entregas en zona 10',proveedor:'Fletes Rápidos',monto:400,dias:2},
];
