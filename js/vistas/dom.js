/* Vista: utilidades de DOM y el aviso flotante (toast). */

import {UI} from '../config/app.js';

export const $=s=>document.querySelector(s);
export const $$=s=>[...document.querySelectorAll(s)];

let tt;
export function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),UI.duracionAviso)}
