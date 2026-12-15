/* Modelo: catálogo de muebles, materiales, estados de pedido y reglas de precio por medida. */

export const WOODS=[['Chocolate','#4a2c24'],['Nogal','#6e4034'],['Cedro','#a8703f'],['Arena','#c9ae80'],['Blanco','#ece6da']];
/* Tipo de puerta (espejo, madera tallada o vidrio). Se guarda en la línea del carrito en el campo `fab`
   (columna `tela` de la base) para no cambiar el esquema: [nombre, código]. */
export const DOORS=[['Espejo','m'],['Madera tallada','p'],['Vidrio','v']];
export const FABS=DOORS;
export const CATS={dormitorio:'Dormitorio',cocina:'Cocina',comedor:'Comedor'};
export const STEPS=['Recibido','En fabricación','Listo para entrega','Entregado'];
export const MESSENGER='https://m.me/mueblesbantzugt';
/* Color de fondo de cada mueble en la tienda (tonos de la marca). */
export const TINT={zambra:'#d9b46c',kala:'#c98b72',toliman:'#b5a07a',soloma:'#d8a98f',tocador:'#c7ad8a',santaelena:'#e0c58f',mabel:'#bf9b7a',galicia:'#cfb07c'};

/* Muebles reales de Bán-Tzu (de su Facebook e Instagram). Los nombres son los suyos; los precios y medidas son de referencia
   hasta que el cliente confirme su lista oficial (el precio de Mabel sí es real, de 2020).
   wd = ancho en cm · m = modelo 3D · o = opciones del modelo · door = tipo de puerta de fábrica. */
export const P=[
 {id:'zambra',n:'Closet Zambra',c:'dormitorio',m:'ropero',o:{W:200,H:200,D:55,n:4,dr:3,strip:1},door:'m',wd:200,sz:[160,200,250,'Ancho',[['Compacto',160],['Estándar',200],['Grande',250]]],p:8900,dim:'4 puertas con espejo y cajonera central · 200 × 55 × 200 cm',seal:'Más vendido',stock:4},
 {id:'kala',n:'Ropero Kala',c:'dormitorio',m:'ropero',o:{W:120,H:190,D:52,n:2,top:3,strip:1},door:'m',wd:120,sz:[90,120,170,'Ancho',[['2 puertas',120],['3 puertas',170]]],p:5300,old:6200,dim:'2 puertas con espejo y maletero · 120 × 52 × 190 cm',seal:'−15%',stock:6},
 {id:'toliman',n:'Ropero Tolimán',c:'dormitorio',m:'ropero',o:{W:100,H:196,D:52,n:2,strip:1},door:'m',wd:100,p:4700,dim:'2 puertas altas con espejo · 100 × 52 × 196 cm',stock:0},
 {id:'soloma',n:'Closet Soloma',c:'dormitorio',m:'ropero',o:{W:160,H:195,D:52,n:4,dr:2},door:'p',wd:160,sz:[130,160,210,'Ancho',[['Compacto',130],['Estándar',160],['Grande',210]]],p:7400,dim:'Puertas con paneles y cajones · 160 × 52 × 195 cm',seal:'A medida',stock:3},
 {id:'tocador',n:'Mueble con espejo iluminado',c:'dormitorio',m:'tocador',o:{},wd:112,p:3600,dim:'Tocador con espejo y luz · 112 × 42 × 165 cm · nombre por confirmar',seal:'Nuevo',stock:5},
 {id:'santaelena',n:'Alacena Santa Elena',c:'cocina',m:'alacena',o:{},door:'v',wd:90,p:4200,dim:'Nicho para microondas, puertas y cajón · 90 × 48 × 200 cm',stock:7},
 {id:'mabel',n:'Trinchante Mabel',c:'comedor',m:'trinchante',o:{hutch:'niche',low:3},door:'p',wd:132,p:3175,dim:'Vitrina con espejo y 4 cajones · 132 × 44 × 190 cm',seal:'Clásico',stock:3},
 {id:'galicia',n:'Trinchante Galicia',c:'comedor',m:'trinchante',o:{hutch:'full'},door:'v',wd:132,p:3900,dim:'Vitrina de vidrio, 4 puertas y cajones · 132 × 44 × 190 cm',stock:2},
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
/* sel.fab trae el código de puerta guardado en el carrito. */
export const matOf=(p,sel)=>({wood:(sel&&sel.wood)||WOODS[p.w??0][1],door:(sel&&(sel.door||sel.fab))||p.door||'m',...(p.o||{})});
