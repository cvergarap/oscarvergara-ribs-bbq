# Propuesta: QR de Bre-B al registrar el pedido

## Por qué
El pago se coordina por WhatsApp. Mostrar el QR de Bre-B (sistema de pagos inmediatos de
Colombia) en la pantalla "¡Pedido registrado!" evita idas y vueltas: el cliente paga de una vez.

## Qué cambia
- La confirmación muestra el bloque "Paga con Bre-B": QR, total a pagar e indicación de enviar
  el comprobante por WhatsApp.
- El QR es la imagen que entrega el banco del negocio, guardada en `web/public/qr-breb.png`.
  Si el archivo no existe, el bloque no se muestra (la web sigue funcionando como antes).
- Se actualiza la regla de CLAUDE.md "la web no muestra datos de pago": ahora muestra el QR
  (público por naturaleza); sigue sin recibir ni guardar datos de pago ni comprobantes.

## Fuera de alcance
- Adjuntar el QR en el enlace de WhatsApp: los enlaces `wa.me`/`api.whatsapp.com` solo llevan
  texto, no imágenes.
- Confirmación automática del pago (Fase 2).

## Decisiones
- Imagen en el repositorio (no en Config): simple y sin dependencias; cambiar el QR exige
  reemplazar el archivo y publicar. Un QR estático no trae el monto: se muestra el total aparte.
- Pendiente del dueño: entregar el PNG del QR del banco.
