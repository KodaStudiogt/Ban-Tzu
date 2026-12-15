/* Modelo: frontera de datos de la app. Elige el almacén según js/config/entorno.js:
   - 'supabase' → almacen-supabase.js (usuarios en Supabase Auth, datos en tablas bt_* con RLS).
   - 'local'    → almacen-local.js (todo en el navegador, con datos de demostración).
   Ambos tienen la misma API, así que el resto de la app no sabe cuál se usa. */

import {ENTORNO} from '../config/entorno.js';

const usarSupabase=ENTORNO.modo==='supabase'&&ENTORNO.supabaseUrl&&ENTORNO.supabaseClavePublica;
export const Store=usarSupabase?(await import('./almacen-supabase.js')).StoreSupabase:(await import('./almacen-local.js')).StoreLocal;
