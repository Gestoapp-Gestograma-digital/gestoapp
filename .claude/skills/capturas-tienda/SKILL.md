---
name: capturas-tienda
description: Genera las capturas de GestoApp para la App Store (6,9", 1320 × 2868) y Google Play (1080 × 1920) con el estilo de la tienda (fondo liso, título de dos líneas, subtítulo y la captura real dentro de un marco de teléfono). Usar cuando haya que rehacer, agregar o cambiar capturas o textos de las tiendas.
---

# Capturas para las tiendas

`scripts/capturas-tienda.mjs` arma las imágenes con `@napi-rs/canvas` (devDependency) y la
fuente Geist de `node_modules/@expo-google-fonts/geist`. El marco, la sombra y la disposición
son los de las capturas publicadas con la versión 1.0 (todas las medidas están arriba del
script, en `COLORES` y `DISENO`, en píxeles de la captura de 1320 px).

Hay una versión genérica para cualquier app, con la configuración de estilo en el JSON, en
https://github.com/bautistaribotta/store-screenshots-skill.

## Antes de generar: preguntar siempre

La fuente, los colores y los textos dependen de la app y los decide el usuario. Nunca
elegirlos por tu cuenta, aunque haya un valor recomendado o el JSON ya los tenga: preguntar
cada vez (con la herramienta de preguntas si está), con la recomendación primero, y esperar la
respuesta.

1. **Fuente** del título y del subtítulo. Recomendado: Geist, la fuente de la app (Bold para
   el título, Regular para el subtítulo).
2. **Color de fondo.** Recomendado: `#eceff3` (`sunken` del tema).
3. **Colores del texto.** Recomendado: `#15191e` (`ink`) para el título y `#5c636d`
   (`textMuted`) para el subtítulo.
4. **Títulos y subtítulos** de cada captura: proponerlos a partir de lo que muestra cada
   pantalla y lo que la app hace de verdad, y dejar que el usuario los corrija.
5. **Tiendas**: App Store, Google Play o las dos.

Si el usuario elige otra fuente o colores, cambiarlos en `COLORES`, `DISENO` y el registro de
fuentes del script.

## Archivos

- `assets/tienda/capturas.json`: lista de capturas, con títulos y subtítulos.
- `assets/tienda/originales/`: capturas sin marco de la app (entrada). Si no están, pedírselas
  al usuario.
- `assets/tienda/capturas/`: salida para la App Store (1320 × 2868).
- `assets/tienda/capturas/play/`: salida para Google Play (1080 × 1920, 9:16).

Las dos salidas son PNG RGB de 24 bits, sin canal alfa (ninguna tienda acepta transparencia).

## Pasos

1. Conseguir las capturas sin marco y copiarlas a `assets/tienda/originales/`. Sirven las de la
   web (`npx expo start --web` con el navegador en tamaño de teléfono, p. ej. 440 × 956 a 3×,
   que da 1320 × 2868) o las de un simulador o un build de desarrollo. En Android los builds de
   release bloquean las capturas (FLAG_SECURE). Usar datos de ejemplo, nunca de pacientes reales.
2. Editar `assets/tienda/capturas.json`:

   ```json
   {
     "originales": "originales",
     "capturas": [
       {
         "archivo": "1-calculo-rapido.png",
         "captura": "1-calculo-rapido.png",
         "titulo": "Edad gestacional\ny FPP en segundos",
         "subtitulo": "Por FUM o por ecografía, con aviso de discordancia.",
         "barra": "dibujar",
         "play": { "subtitulo": "…" }
       }
     ]
   }
   ```

   - `archivo`: nombre de salida (el número da el orden en la tienda). `captura`: nombre en
     `originales/`.
   - `titulo`: dos líneas separadas por `\n`, cortas (unas 20 letras por línea como máximo:
     mirar que entren con margen). `subtitulo`: una línea, de hasta ~55 caracteres.
   - `barra`: `"dibujar"` (por defecto) si la captura **no** trae barra de estado, como las de
     la web: el script dibuja la hora 9:41, la señal, el wifi y la batería, y pone la captura
     debajo. `"captura"` si la captura ya trae su propia barra (simulador o teléfono): la pone
     desde arriba y solo dibuja la cámara encima.
   - `appstore` / `play`: objetos opcionales que pisan `titulo`, `subtitulo`, `captura` o
     `barra` para una sola tienda, o `false` para no generar esa tienda. En Play no nombrar el
     iPhone (decir «teléfono»).
3. Generar:

   ```bash
   node scripts/capturas-tienda.mjs                          # todas, las dos tiendas
   node scripts/capturas-tienda.mjs --solo play               # una tienda (appstore | play)
   node scripts/capturas-tienda.mjs --solo 4-pacientes.png    # una captura
   node scripts/capturas-tienda.mjs --salida <carpeta>        # probar sin pisar las de la tienda
   ```

4. Mirar cada resultado (con Read) y mostrárselo al usuario: títulos que no se salgan, la
   captura bien ubicada bajo la barra de estado y sin franjas raras arriba o abajo.

## Diseño

- Fondo `#eceff3`. Título Geist Bold 92 px, color `#15191e`, centrado, líneas a 111 px.
  Subtítulo Geist Regular 45 px, `#5c636d`.
- Teléfono de 968 × 2154 px en (176, 591), radio 140, aro exterior `#3e4249`, cuerpo
  `#181b20`, bisel de 32 px y pantalla con radio 110; dos sombras suaves hacia abajo.
- App Store: isla dinámica y barra de iOS; el teléfono entra completo.
- Google Play: mismas proporciones escaladas a 1080 px de ancho, cámara perforada en vez de la
  isla (Play no quiere marcos de otros dispositivos) y el teléfono se corta abajo para que la
  pantalla se lea a ese tamaño.

## Requisitos de las tiendas (verificados en diciembre de 2026)

- **App Store**: 6,9" en vertical, 1320 × 2868. PNG o JPEG sin transparencia. Las capturas de
  una versión ya publicada no se cambian: se suben con la versión siguiente.
- **Google Play** (teléfono): de 2 a 8 capturas, PNG o JPEG de hasta 8 MB, cada lado entre
  320 y 3840 px y el lado largo no más del doble del corto. Para aparecer en las
  recomendaciones con capturas hacen falta al menos 4 de 1080 px o más en 9:16 (mínimo
  1080 × 1920). Si se cambia el tamaño en `TIENDAS.play`, mantener 9:16.

Un cambio en `assets/tienda/` que llega a `main` vuelve a publicar las páginas legales en
GitHub Pages (`.github/workflows/legales.yml`); no hace daño, solo vuelve a publicar.
