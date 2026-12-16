# Propuesta: página para compartir la web con un QR

## Qué
Una página `/compartir` con un afiche vertical (logo, "Costillas BBQ", salsas, frase que
invita a pedir y un código QR) pensado para tomarle una captura y publicarla en redes.
El QR lleva a la landing (`/?ref=qr`). Se llega desde un enlace en el pie de la web.

## Por qué
El dueño quiere que sus clientes y él mismo puedan compartir la web sin escribir enlaces.

## Decisiones
- QR generado en el navegador con la librería `qrcode` que ya usa PagoQr a partir de
  `window.location.origin`: si cambia el dominio, el QR se actualiza solo.
- Sin backend ni datos de clientes. Las salsas salen de `obtenerEstado()`.
- Botones "Compartir" (comparte el afiche como imagen PNG con la Web Share API; si el
  dispositivo no lo admite, no hace nada). En computador copia la imagen al portapapeles y "Copiar enlace" fuera del afiche, para que no salgan
  en la captura. La página es `noindex`.
- `?ref=qr` en el enlace permite distinguir estas visitas en las analíticas de Cloudflare.
- El PNG se genera en el navegador con `html-to-image` (dependencia nueva, MIT) cuando cargan
  el QR y las salsas, para que `navigator.share` se llame al instante al tocar el botón.
