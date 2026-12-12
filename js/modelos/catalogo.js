/* Modelo: catálogo de muebles, materiales, estados de pedido y reglas de precio por medida. */

export const WOODS=[['Nogal','#6e4034'],['Cedro','#a8703f'],['Arena','#c9ae80'],['Marfil','#e2d6c3']];
export const FABS=[['Marfil','#e6dccb'],['Cacao','#8b6a4f'],['Chocolate','#4a2c24'],['Oliva','#5d6b4a']];
export const CATS={sala:'Sala',comedor:'Comedor',recamara:'Recámara',oficina:'Oficina'};
export const STEPS=['Recibido','En fabricación','Listo para entrega','Entregado'];

export const P=[
 {id:'aldea',sz:[180,210,300,'Largo',[['Estándar',210],['Grande',250],['Extra grande',300]]],n:'Sala Aldea',c:'sala',m:'sofa',p:7850,dim:'Sofá de 3 plazas · 210 × 90 × 85 cm',seal:'Nuevo',w:2,f:0,stock:6},
 {id:'ceiba',sz:[240,260,340,'Largo',[['Estándar',260],['Grande',300],['Extra grande',340]]],n:'Esquinero Ceiba',c:'sala',m:'esq',p:9100,old:10700,dim:'Esquinero con chaise · 260 × 200 cm',seal:'−15%',w:1,f:1,stock:2},
 {id:'volcan',sz:[80,120,160,'Largo',[['Pequeña',90],['Estándar',120],['Grande',160]]],n:'Mesa de centro Volcán',c:'sala',m:'centro',p:1480,dim:'120 × 70 × 46 cm con repisa',w:1,stock:14},
 {id:'roble',sz:[160,210,300,'Largo de la mesa',[['Estándar',210],['Grande',260],['Extra grande',300]]],n:'Comedor Roble 6',c:'comedor',m:'mesa',o:{six:true},p:6400,dim:'Mesa 210 × 110 cm · 6 sillas',seal:'Más vendido',w:1,f:2,stock:3},
 {id:'atitlan',sz:[140,210,260,'Largo de la mesa',[['Compacta',160],['Estándar',210],['Grande',260]]],n:'Comedor Atitlán 4',c:'comedor',m:'mesa',p:4900,dim:'Mesa 210 × 110 cm · 4 sillas',w:2,f:1,stock:5},
 {id:'cedro',sz:[100,176,220,'Ancho',[['Individual',100],['Matrimonial',176],['King',210]]],n:'Cama Cedro',c:'recamara',m:'cama',p:4200,dim:'Matrimonial · 176 × 216 cm',seal:'A medida',w:1,f:0,stock:9},
 {id:'ropero',sz:[80,120,220,'Ancho',[['2 puertas',120],['3 puertas',170],['4 puertas',220]]],n:'Ropero Pacaya',c:'recamara',m:'ropero',p:5300,old:6200,dim:'2 puertas · 120 × 52 × 190 cm',seal:'−15%',w:0,stock:0},
 {id:'ejecutivo',sz:[120,190,240,'Largo',[['Compacto',140],['Estándar',190],['Grande',240]]],n:'Escritorio Ejecutivo',c:'oficina',m:'escr',p:2950,dim:'190 × 84 × 78 cm con cajonera',w:1,stock:4},
 {id:'koda',n:'Silla Ergonómica Koda',c:'oficina',m:'silla',p:1250,dim:'Respaldo alto · brazos fijos',seal:'Nuevo',f:2,stock:22},
];
export const prod=id=>P.find(p=>p.id===id);

/* Precios y descuentos. p.p es el precio que se cobra; si hay descuento, p.old es el precio normal (se muestra tachado). */
export const precioNormal=p=>p.old||p.p;
export const descuentoDe=p=>p.old?Math.round((1-p.p/p.old)*100):0;
/* Precio final con descuento, redondeado al quetzal. La base de datos usa la misma cuenta (bt_cambiar_precio). */
export const conDescuento=(precio,d)=>Math.round(precio*(100-d)/100);
/* Sello de la tarjeta: "−N%" con descuento; sin descuento se quita un "−N%" viejo y se respeta otro (Nuevo, Más vendido...). */
export const selloCon=(sello,d)=>d>0?`−${d}%`:(sello&&sello.startsWith('−')?null:sello||null);
/* Pone en el catálogo el precio que manda el servidor o el panel. */
export function aplicarPrecio(p,{precio,anterior,sello}){
  p.p=precio;
  if(anterior)p.old=anterior;else delete p.old;
  if(sello)p.seal=sello;else delete p.seal;
}
export const sizeOf=p=>p.sz?{min:p.sz[0],base:p.sz[1],max:p.sz[2],label:p.sz[3],presets:p.sz[4]}:null;
export const unitPrice=(p,cm)=>{const s=sizeOf(p);return !s||!cm?p.p:Math.round(p.p*cm/s.base/10)*10};
export const oldPrice=(p,cm)=>{const s=sizeOf(p);return !p.old?0:(!s||!cm?p.old:Math.round(p.old*cm/s.base/10)*10)};
export const matOf=(p,sel)=>({wood:(sel&&sel.wood)||WOODS[p.w??1][1],fab:(sel&&sel.fab)||FABS[p.f??0][1],...(p.o||{})});
