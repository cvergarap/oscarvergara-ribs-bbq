# Propuesta: QR de Bre-B al registrar el pedido (fijo o dinámico) y página /pago

## Por qué
El pago se coordina por WhatsApp. Mostrar el QR de Bre-B (pagos inmediatos de Colombia) al
registrar el pedido evita idas y vueltas. Además hace falta una página solo con el QR cuyo
enlace se pueda mandar en los mensajes de WhatsApp.

## Qué cambia
- **Dos claves nuevas en Config:** `qr_tipo` (`Fijo` o `Dinámico`, lista desplegable) y `qr_url`.
  - **Fijo:** imagen del QR. Si `qr_url` está vacío se usa `web/public/qr-breb.svg` (el QR del
    banco regenerado en SVG, nítido); si trae un enlace https, se muestra esa imagen.
  - **Dinámico:** la web genera el QR en el navegador con el texto de `qr_url` (enlace de pago
    o código), reemplazando `{total}` y `{numero}` por los del pedido.
- **Confirmación del pedido:** bloque "Paga con Bre-B" con el QR, el total y la indicación de
  enviar el comprobante por WhatsApp; enlace "Ver el QR en una página aparte".
- **Página `/pago`:** abre el PDF del banco con todos los datos (`web/public/qr-breb.pdf`: QR,
  nombre y llave). La versión en página, solo con el QR, es `/pago?vista=pagina` y admite `&total=38000&n=12` opcionales (valor y N.º de pedido) y
  botón "Enviar comprobante" por WhatsApp. No indexable (`noindex`).
- Se actualiza la regla de CLAUDE.md "la web no muestra datos de pago": ahora muestra el QR
  (público por naturaleza); sigue sin recibir ni guardar datos de pago ni comprobantes.
- Script 1.6.0 (GET con `qr_tipo` y `qr_url`); `configurarHoja()` agrega las claves.

## Decisiones
- QR fijo en SVG: el PDF del banco traía el QR en baja resolución. Se decodificó su contenido
  y se regeneró como SVG; el SVG se verificó decodificándolo y da exactamente el mismo texto.
- Un QR estático no trae el monto: la pantalla muestra el total aparte.
- Dinámico = generado en el navegador (librería `qrcode`, cargada solo cuando se necesita).
- Si no hay QR utilizable, el bloque no se muestra y la web sigue funcionando.

## Fuera de alcance
- Adjuntar la imagen en el enlace de WhatsApp (solo admite texto): se manda el enlace `/pago`.
- Confirmación automática del pago (Fase 2).
