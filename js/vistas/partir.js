/* Vista: parte un texto en palabras o en letras para animarlas una por una.
   Conserva los saltos de línea y los elementos de adentro (como <br> o <i>); las palabras no se cortan al saltar de línea.
   Con letras, el texto completo queda en aria-label para que los lectores de pantalla no lo deletreen. */

const nuevo=(clase,txt)=>{const s=document.createElement('span');s.className=clase;if(txt!=null)s.textContent=txt;return s};

export function partir(el,modo='palabras'){
  if(el.__piezas)return el.__piezas;
  const piezas=[],letras=modo==='letras';
  if(letras&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.textContent.replace(/\s+/g,' ').trim());
  const recorrer=nodo=>{
    for(const n of [...nodo.childNodes]){
      if(n.nodeType===1){if(n.tagName.toLowerCase()!=='svg'&&!n.classList.contains('sr'))recorrer(n);continue}
      if(n.nodeType!==3||!n.textContent.trim())continue;
      const frag=document.createDocumentFragment();
      for(const w of n.textContent.split(/(\s+)/)){
        if(!w)continue;
        if(/^\s+$/.test(w)){frag.append(' ');continue}
        const pal=nuevo('pw');
        if(letras){for(const c of w){const m=nuevo('pm'),ch=nuevo('pc',c);m.append(ch);pal.append(m);piezas.push(ch)}pal.setAttribute('aria-hidden','true')}
        else{pal.textContent=w;piezas.push(pal)}
        frag.append(pal);
      }
      n.replaceWith(frag);
    }
  };
  recorrer(el);
  piezas.forEach((p,i)=>p.style.setProperty('--i',i));
  el.style.setProperty('--n',piezas.length);
  el.__piezas=piezas;
  return piezas;
}
