/* Controlador: saltos de la página (el enlace "Baja para explorar" y el mapa de la galería).
   La rueda del mouse, el trackpad y el dedo usan el desplazamiento propio del navegador: lo resuelve fuera de JavaScript,
   así que nunca se traba aunque la página esté ocupada. Antes la rueda se movía con JavaScript cuadro por cuadro y con
   topes de velocidad en las escenas, y cualquier trabajo extra frenaba el scroll. Las escenas animadas (el mueble que
   entra flotando y la galería) siguen al scroll con su propia suavidad. */

const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Lleva la página a y con el desplazamiento suave del navegador. */
export function desplazarA(y){
  const top=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,y));
  scrollTo({top,behavior:reduce?'instant':'smooth'});
}
