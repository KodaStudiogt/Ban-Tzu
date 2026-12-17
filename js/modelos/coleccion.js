/* Modelo: la colección de Bán-Tzu que vende Comercial EDEN (https://www.comercialeden.com, marca "Ban-Tzu").
   Nombres, precios y descripciones tal como los publica la tienda; las fotos son las suyas, guardadas en assets/img/eden
   para no depender de otro servidor. `sala` apunta al mueble del catálogo 3D cuando es el mismo modelo (Zambra y Soloma),
   y `color` es el tono de cada foto que tiñe el fondo de la galería al llegar a ese mueble. */

export const EDEN={nombre:'Comercial EDEN',busqueda:'https://www.comercialeden.com/search/?field=Muebles+ban-tzu'};
const P='https://www.comercialeden.com/products/';

export const COLECCION=[
 {id:'zambra',n:'Closet Familiar Zambra',tipo:'Closet · 4 cuerpos',p:6211,url:P+'287/closeth-familiar-zambra',
  mat:'MDF y melamina, bases de madera sólida',det:'Espejo a los costados, separadores y serchero',estilo:'Colonial',sala:'zambra',
  fotos:['zambra','zambra-abierto'],color:'#c39482'},
 {id:'soloma',n:'Closet Soloma',tipo:'Closet familiar',p:7085,url:P+'288/closeth-soloma',
  mat:'MDF y melamina, bases de madera sólida',det:'Espejo a los costados, pintura de alta calidad',estilo:'Colonial',sala:'soloma',
  fotos:['soloma','soloma-abierto'],color:'#d0a084'},
 {id:'arsenio',n:'Closet Arsenio',tipo:'Closet familiar',p:5973,url:P+'289/closeth-arsenio',
  mat:'MDF y melamina, bases de madera sólida',det:'Espejo al costado, separadores y serchero',estilo:'Colonial',
  fotos:['arsenio','arsenio-abierto'],color:'#bf918a'},
 {id:'monaco',n:'Ropero Mónaco',tipo:'Ropero',p:5670,url:P+'394/ropero-monaco',
  mat:'Melamina',det:'Diseño elegante y funcional',estilo:'Moderno',
  fotos:['monaco','monaco-2'],color:'#c5a088'},
 {id:'boho',n:'Ropero Boho',tipo:'Ropero',p:5250,url:P+'393/ropero-boho',
  mat:'Melamina',det:'Diseño elegante y funcional',estilo:'Moderno',
  fotos:['boho','boho-2'],color:'#d6b68f'},
 {id:'verona',n:'Trinchante Verona',tipo:'Trinchante',p:5886,url:P+'348/trinchante-verona',
  mat:'MDF y melamina, bases de madera sólida',det:'Cubierta tipo mármol y espacio para microondas',estilo:'Colonial',
  fotos:['verona','verona-frente'],color:'#c09488'},
 {id:'andalucia',n:'Trinchante Andalucía',tipo:'Trinchante',p:4624,url:P+'392/trinchante-andalucia',
  mat:'Estructura de madera con melamina y MDF',det:'Trinchante moderno para el comedor',estilo:'Moderno',
  fotos:['andalucia','andalucia-2'],color:'#c9b6a0'},
];
export const fotoDe=nombre=>`assets/img/eden/${nombre}.webp`;
