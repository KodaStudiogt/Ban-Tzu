/* Vista: miniaturas 3D estáticas de los muebles (carrito, pedidos, favoritos, inventario del panel). */

import {prod,matOf} from '../modelos/catalogo.js';
import {mount} from './motor3d.js';

export function hydrateThumbs(root){(root||document).querySelectorAll('.th[data-pid]').forEach(s=>{const p=prod(s.dataset.pid);if(!p)return;mount(s,p.m,{...matOf(p,{wood:s.dataset.wood||undefined,fab:s.dataset.fab||undefined}),static:true,k:.74,ry:35,rx:-22})})}
