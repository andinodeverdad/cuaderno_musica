# Cuaderno de Música

Cancionero personal de guitarra y voz, pensado para leer desde un iPad. Abre una ficha para leerla o editarla. El repertorio inicial incluye las letras, los acordes y la tablatura disponible de las 36 fichas suministradas para publicar. Las ediciones, los favoritos y las listas se guardan en el navegador.

## Uso

- En **Configuración → Importar cancionero ZIP**, selecciona un archivo con las fichas Markdown numeradas. El contenido se procesa en este navegador y se conserva la ficha original. La importación completa las fichas del repertorio que están vacías y conserva las que ya tienen contenido.

- Escribe acordes ChordPro entre corchetes justo antes de la sílaba, por ejemplo `[G]Hoy camino junto al [D]mar`. Usa `{start_of_verse}` y `{end_of_verse}` para marcar un verso. También puedes importar texto con una línea de acordes monoespaciada encima de cada línea de letra.
- Las **Posiciones** indican el tono de los acordes que tocas. El **Tono real** añade la altura de la cejilla. La cejilla de lectura no cambia las posiciones escritas.
- Pulsa **Tocar** para ampliar la letra. **Auto-desplazar** inicia el desplazamiento y **Ajustes de lectura** permite cambiar su velocidad. Pantalla completa y bloqueo de pantalla dependen del navegador.
- Abre el sitio con conexión y espera a ver **Disponible sin conexión** en Configuración. En Safari para iPad puedes usar **Compartir → Añadir a pantalla de inicio**. Si alternas entre Safari y la aplicación de inicio, exporta un respaldo para transferir la biblioteca.
- Usa **Descargar respaldo** en Configuración antes de borrar datos del navegador o para transferir tu repertorio a otro dispositivo.

## Desarrollo

El código fuente está en `app/`. Requiere Node.js 22.13 o posterior.

```sh
cd app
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

GitHub Pages publica la raíz de `main`. Para actualizar el sitio, ejecuta `npm ci` y `npm run build` en `app/`, copia el contenido de `app/dist/` a la raíz del repositorio y conserva `.nojekyll`. Quita los recursos generados que ya no aparezcan en la compilación. La biblioteca personal se guarda en el navegador.

El service worker exige HTTPS o localhost. Cada compilación obtiene su propia caché de recursos.
