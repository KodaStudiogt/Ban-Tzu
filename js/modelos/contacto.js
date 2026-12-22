/* Modelo: a dónde va cada botón de contacto. Con número de WhatsApp en js/config/app.js (CONTACTO.whatsapp), "Cotizar"
   abre WhatsApp con el mensaje ya escrito; sin número, abre Messenger. */

import {CONTACTO} from '../config/app.js';

export const hayWhatsApp=!!CONTACTO.whatsapp;
export const enlaceCotizar=(texto=CONTACTO.saludo)=>hayWhatsApp?`https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(texto)}`:CONTACTO.messenger;
export const canalCotizar=hayWhatsApp?'WhatsApp':'Messenger';
