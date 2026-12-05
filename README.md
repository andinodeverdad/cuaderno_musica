# Cuaderno de Música

Cancionero personal de guitarra y voz, pensado para leer desde un iPad. El repertorio inicial contiene 36 fichas. Abre una ficha y elige **Importar letra y acordes** para guardar tu propio arreglo. Los datos viven en el navegador. El código publicado no contiene las canciones que importes.

## Uso

- Escribe acordes ChordPro entre corchetes justo antes de la sílaba, por ejemplo `[G]Hoy camino junto al [D]mar`. Usa `{start_of_verse}` y `{end_of_verse}` para marcar un verso. También puedes importar texto con una línea de acordes monoespaciada encima de cada línea de letra.
- Las **Posiciones** indican el tono de los acordes que tocas. El **Tono real** añade la altura de la cejilla. La cejilla de lectura no cambia las posiciones escritas.
- Pulsa **Tocar** para ampliar la letra. **Auto-desplazar** inicia el desplazamiento y **Ajustes de lectura** permite cambiar su velocidad. Pantalla completa y bloqueo de pantalla dependen del navegador.
- Abre el sitio con conexión y espera a ver **Disponible sin conexión** en Configuración. En Safari para iPad puedes usar **Compartir → Añadir a pantalla de inicio**. Si alternas entre Safari y la aplicación de inicio, exporta un respaldo para transferir la biblioteca.
- Usa **Descargar respaldo** en Configuración antes de borrar datos del navegador o para transferir tu repertorio a otro dispositivo.

## Desarrollo

Requiere Node.js 22.13 o posterior.

```sh
npm ci
npm test
npm run dev
```

Para comprobar el modo sin conexión y ejecutar la prueba de navegador, compila y sirve la aplicación de producción.

```sh
npm run build
npm run preview -- --port 3000
```

En otro terminal, ejecuta `node browser.test.mjs`. Puedes definir `CHROMIUM_PATH` para usar otra instalación de Chromium y `TEST_URL` para probar una publicación dedicada.

## GitHub Pages

Para un sitio con acceso restringido, hace falta una organización de GitHub Enterprise Cloud que permita publicar GitHub Pages en modo privado. La visibilidad privada del repositorio por sí sola no restringe el acceso al sitio.

El repositorio fuente puede usar `main` para el código y `gh-pages` para la publicación. Después de ejecutar `npm ci` y `npm run build`, coloca el contenido de `dist/` en la raíz de `gh-pages`, añade un archivo vacío `.nojekyll` y configura GitHub Pages para publicar esa rama desde `/ (root)`. La compilación usa rutas relativas y admite las URLs de proyecto de GitHub Pages.

El service worker exige HTTPS o localhost. Cada compilación obtiene su propia caché de recursos. La biblioteca y sus respaldos se gestionan por separado.
