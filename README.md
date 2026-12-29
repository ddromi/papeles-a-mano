# Papeles a mano

App web personal: guarda papeles de viaje cifrados en el aparato y los trae al pedirlos. No tiene servidor propio.

- `buscar.js`: reconocimiento y buscador, sin red.
- `faltantes.js`: compara lo guardado con el viaje confirmado y arma los avisos.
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
