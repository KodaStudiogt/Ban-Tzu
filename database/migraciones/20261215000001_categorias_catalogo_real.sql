-- Bán-Tzu · Catálogo real: los muebles de su Facebook e Instagram (mismos que js/modelos/catalogo.js).
-- Paso 1 de 2: agrega las secciones nuevas. Va en un archivo aparte porque Postgres no deja usar un valor de enum
-- en la misma transacción en que se crea.
alter type public.bt_categoria_mueble add value if not exists 'dormitorio';
alter type public.bt_categoria_mueble add value if not exists 'cocina';
