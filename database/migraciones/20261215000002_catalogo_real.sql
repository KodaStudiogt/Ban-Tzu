-- Bán-Tzu · Catálogo real: los muebles de su Facebook e Instagram (mismos que js/modelos/catalogo.js).
-- Paso 2 de 2: inserta los muebles reales y sus existencias. No borra ni cambia nada de lo que ya existe
-- (los muebles de ejemplo siguen en la base, pero la tienda ya no los muestra).
-- Los precios y medidas son de referencia hasta que el cliente confirme su lista oficial; el de Mabel (Q3,175) es real, de 2020.
-- Los pedidos de ejemplo que mencionen muebles viejos dejan de mostrarse en la tienda; bórralos desde el panel de Supabase si estorban.
-- La columna tela_def no se usa en el catálogo real: el tipo de puerta (espejo, madera tallada o vidrio) se guarda en bt_pedido_items.tela.

insert into public.bt_productos
  (id, nombre, categoria, modelo_3d, precio_base, precio_anterior, dimensiones, sello, madera_def, tela_def, opciones_3d,
   medida_min, medida_base, medida_max, medida_etiqueta, medida_opciones)
values
  ('zambra', 'Closet Zambra', 'dormitorio', 'ropero', 8900, null, '4 puertas con espejo y cajonera central · 200 × 55 × 200 cm', 'Más vendido', 0, 0, '{"W":200,"H":200,"D":55,"n":4,"dr":3,"strip":1}', 160, 200, 250, 'Ancho', '[["Compacto",160],["Estándar",200],["Grande",250]]'),
  ('kala', 'Ropero Kala', 'dormitorio', 'ropero', 5300, 6200, '2 puertas con espejo y maletero · 120 × 52 × 190 cm', '−15%', 0, 0, '{"W":120,"H":190,"D":52,"n":2,"top":3,"strip":1}', 90, 120, 170, 'Ancho', '[["2 puertas",120],["3 puertas",170]]'),
  ('toliman', 'Ropero Tolimán', 'dormitorio', 'ropero', 4700, null, '2 puertas altas con espejo · 100 × 52 × 196 cm', null, 0, 0, '{"W":100,"H":196,"D":52,"n":2,"strip":1}', null, null, null, null, null),
  ('soloma', 'Closet Soloma', 'dormitorio', 'ropero', 7400, null, 'Puertas con paneles y cajones · 160 × 52 × 195 cm', 'A medida', 0, 0, '{"W":160,"H":195,"D":52,"n":4,"dr":2}', 130, 160, 210, 'Ancho', '[["Compacto",130],["Estándar",160],["Grande",210]]'),
  ('tocador', 'Mueble con espejo iluminado', 'dormitorio', 'tocador', 3600, null, 'Tocador con espejo y luz · 112 × 42 × 165 cm · nombre por confirmar', 'Nuevo', 0, 0, '{}', null, null, null, null, null),
  ('santaelena', 'Alacena Santa Elena', 'cocina', 'alacena', 4200, null, 'Nicho para microondas, puertas y cajón · 90 × 48 × 200 cm', null, 0, 0, '{}', null, null, null, null, null),
  ('mabel', 'Trinchante Mabel', 'comedor', 'trinchante', 3175, null, 'Vitrina con espejo y 4 cajones · 132 × 44 × 190 cm', 'Clásico', 0, 0, '{"hutch":"niche","low":3}', null, null, null, null, null),
  ('galicia', 'Trinchante Galicia', 'comedor', 'trinchante', 3900, null, 'Vitrina de vidrio, 4 puertas y cajones · 132 × 44 × 190 cm', null, 0, 0, '{"hutch":"full"}', null, null, null, null, null)
on conflict (id) do nothing;

insert into public.bt_existencias (producto_id, cantidad) values
  ('zambra', 4),
  ('kala', 6),
  ('toliman', 0),
  ('soloma', 3),
  ('tocador', 5),
  ('santaelena', 7),
  ('mabel', 3),
  ('galicia', 2)
on conflict (producto_id) do nothing;
