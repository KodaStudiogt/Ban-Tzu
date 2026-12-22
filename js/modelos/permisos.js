/* Modelo: roles del equipo y qué módulos del ERP ve cada uno.
   Esto solo decide qué se muestra. Lo que protege los datos es la RLS de la base, con la misma tabla:
   database/migraciones/20261222000002_permisos_y_modulos_erp.sql. Si cambias uno, cambia el otro. */

export const ROLES={admin:'Administrador',ventas:'Ventas',taller:'Taller',bodeguero:'Bodega',finanzas:'Finanzas',cliente:'Cliente'};

const POR_ROL={
  ventas:['pedidos','cotizaciones','cobros','entregas','clientes'],
  taller:['produccion','inventario'],
  bodeguero:['inventario','materiales','entregas'],
  finanzas:['resumen','gastos','cobros','materiales','reportes'],
};
export const esEquipo=rol=>rol==='admin'||rol in POR_ROL;
export const puede=(rol,modulo)=>rol==='admin'||!!POR_ROL[rol]?.includes(modulo);
/* Lo que cada rol puede hacer dentro de un módulo compartido. */
export const vePrecios=rol=>rol==='admin';
export const usaMateriales=rol=>rol==='admin'||rol==='bodeguero';
