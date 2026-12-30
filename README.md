# Papeles a mano

Publicada en https://papeles.cumbralia.com

App web personal: guarda papeles de viaje cifrados en el aparato y los trae al pedirlos. No tiene servidor propio.

- `buscar.js`: reconocimiento y buscador, sin red.
- `faltantes.js`: compara lo guardado con el viaje confirmado y arma los avisos.
- `separar.js`: parte un PDF con documentos de varias personas.
- `app.js`: cifrado (AES-GCM, clave derivada con PBKDF2), guardado en IndexedDB, lectura de PDF y fotos.
- `sw.js`: guarda la app para abrirla sin señal. Al cambiar archivos, subir el número de `VERSION`.
- `lib/`: pdf.js 4.10.38, tesseract.js 6.0.1, fflate 0.8.2 y datos de español.

Probar en una computadora:

```bash
python3 -m http.server 8000
```

Para instalarla en un teléfono hay que servir esta carpeta por HTTPS. No subas papeles ni copias de seguridad a esta carpeta.

## Gmail (opcional)

La app puede buscar mails de viaje con permiso de solo lectura. El navegador habla directo con Google: nada pasa por otro servidor y el permiso queda solo en memoria. Hace falta un ID de cliente propio de Google; los pasos están en la app, en el botón Gmail. No uses ni guardes acá el secreto de cliente.

## Inteligencia artificial (opcional)

Con una clave propia de Claude Console, la app interpreta condiciones y responde preguntas. Viene apagada. Se envía el texto, no las fotos, y antes se tapan nombres cargados, documentos y tarjetas reconocidos. Pasaportes, DNI y partidas quedan afuera salvo que se marque lo contrario. La clave se guarda cifrada en el aparato y no entra en la copia de seguridad.

El SDK de Anthropic está en `lib/anthropic.min.js` (1.25.0, licencia Apache 2.0).

## Cuenta en la nube (opcional)

`nube.js` guarda una copia en un proyecto propio de Supabase. Sube solo lo que ya está cifrado en el aparato; la contraseña de la cuenta se deriva de la clave y no sirve para abrir papeles. La base se crea con `nube.sql`.

`lib/qrcode.js` es [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase, licencia MIT. Compartir usa invitaciones de un solo uso: el invitado entra a la misma app en modo solo ver, y su llave queda cerrada con un PIN o con su cara o huella (`candado.js`).
