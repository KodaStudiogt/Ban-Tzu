/* Entorno: hacia dónde se conectan los datos.
   - 'supabase': usuarios, pedidos, inventario y gastos en Supabase (proyecto compartido con KodaStudio, tablas bt_*).
   - 'local': todo en el navegador (localStorage) con datos de demostración. Lo usan las pruebas automáticas.
   Aquí solo van valores PÚBLICOS: la URL del proyecto y la clave publicable. Están hechas para ir en el navegador;
   lo que protege los datos es la RLS de la base (database/). Nunca poner aquí la service_role ni otra clave secreta. */

export const ENTORNO={
  modo:'supabase',         // 'local' | 'supabase'
  supabaseUrl:'https://dglmtxbkfwjchxigmavc.supabase.co',
  supabaseClavePublica:'sb_publishable_Eyifaz3H4XqQMBkM_G_ojQ_qBLJ0dTd',
  /* Cliente de Supabase servido desde el propio sitio (js/externos/LEEME.md): ningún CDN ejecuta código aquí. */
  supabaseJs:new URL('../externos/supabase-js.js',import.meta.url).href,
};
