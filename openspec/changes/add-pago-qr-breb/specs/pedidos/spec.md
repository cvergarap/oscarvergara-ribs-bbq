# Delta para Pedidos

## ADDED Requirements

### Requirement: QR de pago Bre-B en la confirmación
Tras registrar un pedido, la confirmación MUST mostrar el QR de Bre-B con el total y la
indicación de enviar el comprobante por WhatsApp. Con `qr_tipo` Fijo MUST mostrar la imagen
(`qr_url` o `qr-breb.svg`); con Dinámico MUST generar el QR desde `qr_url` reemplazando
`{total}` y `{numero}`. La web MUST NOT recibir ni guardar datos o comprobantes de pago.

#### Scenario: QR fijo
- **WHEN** `qr_tipo` es Fijo y el cliente termina un pedido de $38.000
- **THEN** ve el QR del banco, "paga $ 38.000" y el botón de WhatsApp

#### Scenario: QR dinámico
- **WHEN** `qr_tipo` es Dinámico y `qr_url` es `https://pago.ejemplo/p?v={total}&n={numero}`
- **THEN** el QR codifica `https://pago.ejemplo/p?v=38000&n=12` para el pedido 12

#### Scenario: Sin QR utilizable
- **WHEN** es Dinámico y `qr_url` está vacío, o la imagen no carga
- **THEN** el bloque no aparece y el resto de la confirmación no cambia

### Requirement: Página de pago
La ruta `/pago` MUST abrir el PDF del banco (`qr-breb.pdf`). La ruta `/pago?vista=pagina` MUST mostrar solo el QR de pago (con total y N.º de pedido si vienen en la
URL) y un botón para enviar el comprobante por WhatsApp.

#### Scenario: Enlace por WhatsApp
- **WHEN** el cliente abre `/pago?vista=pagina&total=38000&n=12`
- **THEN** ve "Pedido #12", "$ 38.000" y el QR
