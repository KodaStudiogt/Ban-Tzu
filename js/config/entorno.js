/* Entorno: hacia dónde se conectan los datos.
   Hoy la app funciona solo con localStorage (modo 'local').
   Al migrar a Supabase (ver database/README.md) se llenan la URL y la clave PÚBLICA (publishable/anon).
   Nunca poner aquí la service_role ni otra clave secreta: este archivo se publica. */

export const ENTORNO={
  modo:'local',            // 'local' | 'supabase'
  supabaseUrl:'',
  supabaseClavePublica:'',
};
