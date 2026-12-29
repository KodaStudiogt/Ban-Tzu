# Librerías externas

Se sirven desde el propio sitio para no ejecutar código de un CDN: así la CSP solo permite scripts propios.

| Archivo | Paquete | Licencia | SHA-256 |
|---|---|---|---|
| `supabase-js.js` | `@supabase/supabase-js@2.120.0` (solo `createClient`) | MIT | `23a8912d2d32fc7ac1970952f2bfaccb036dcc1c464645a4c16f9748cab2fb67` |

Para actualizar, en una carpeta temporal fuera del repo:

```bash
npm init -y && npm i --ignore-scripts @supabase/supabase-js@VERSION esbuild@0.28.2
echo "export {createClient} from '@supabase/supabase-js'" > e.mjs
npx esbuild e.mjs --bundle --format=esm --minify --target=es2020 --platform=browser --legal-comments=inline --outfile=supabase-js.js
```

Copiar el resultado aquí, cambiar la versión y la suma de esta tabla y probar el ingreso contra Supabase. `npm test` revisa la suma.
