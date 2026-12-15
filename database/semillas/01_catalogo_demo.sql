-- Bán-Tzu · Catálogo de DEMOSTRACIÓN (mismos muebles que js/modelos/catalogo.js).
-- Reemplazar por el catálogo real del cliente antes de producción.

insert into public.bt_productos
  (id, nombre, categoria, modelo_3d, precio_base, precio_anterior, dimensiones, sello, madera_def, tela_def, opciones_3d,
   medida_min, medida_base, medida_max, medida_etiqueta, medida_opciones)
values
  ('aldea', 'Sala Aldea', 'sala', 'sofa', 7850, null, 'Sofá de 3 plazas · 210 × 90 × 85 cm', 'Nuevo', 2, 0, '{}', 180, 210, 300, 'Largo', '[["Estándar",210],["Grande",250],["Extra grande",300]]'),
  ('ceiba', 'Esquinero Ceiba', 'sala', 'esq', 9100, 10700, 'Esquinero con chaise · 260 × 200 cm', '−15%', 1, 1, '{}', 240, 260, 340, 'Largo', '[["Estándar",260],["Grande",300],["Extra grande",340]]'),
  ('volcan', 'Mesa de centro Volcán', 'sala', 'centro', 1480, null, '120 × 70 × 46 cm con repisa', null, 1, 0, '{}', 80, 120, 160, 'Largo', '[["Pequeña",90],["Estándar",120],["Grande",160]]'),
  ('roble', 'Comedor Roble 6', 'comedor', 'mesa', 6400, null, 'Mesa 210 × 110 cm · 6 sillas', 'Más vendido', 1, 2, '{"six":true}', 160, 210, 300, 'Largo de la mesa', '[["Estándar",210],["Grande",260],["Extra grande",300]]'),
  ('atitlan', 'Comedor Atitlán 4', 'comedor', 'mesa', 4900, null, 'Mesa 210 × 110 cm · 4 sillas', null, 2, 1, '{}', 140, 210, 260, 'Largo de la mesa', '[["Compacta",160],["Estándar",210],["Grande",260]]'),
  ('cedro', 'Cama Cedro', 'recamara', 'cama', 4200, null, 'Matrimonial · 176 × 216 cm', 'A medida', 1, 0, '{}', 100, 176, 220, 'Ancho', '[["Individual",100],["Matrimonial",176],["King",210]]'),
  ('ropero', 'Ropero Pacaya', 'recamara', 'ropero', 5300, 6200, '2 puertas · 120 × 52 × 190 cm', '−15%', 0, 0, '{}', 80, 120, 220, 'Ancho', '[["2 puertas",120],["3 puertas",170],["4 puertas",220]]'),
  ('ejecutivo', 'Escritorio Ejecutivo', 'oficina', 'escr', 2950, null, '190 × 84 × 78 cm con cajonera', null, 1, 0, '{}', 120, 190, 240, 'Largo', '[["Compacto",140],["Estándar",190],["Grande",240]]'),
  ('koda', 'Silla Ergonómica Koda', 'oficina', 'silla', 1250, null, 'Respaldo alto · brazos fijos', 'Nuevo', 1, 2, '{}', null, null, null, null, null);

insert into public.bt_existencias (producto_id, cantidad) values
  ('aldea', 6),
  ('ceiba', 2),
  ('volcan', 14),
  ('roble', 3),
  ('atitlan', 5),
  ('cedro', 9),
  ('ropero', 0),
  ('ejecutivo', 4),
  ('koda', 22);
