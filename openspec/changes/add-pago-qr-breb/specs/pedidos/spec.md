# Delta para Pedidos

## ADDED Requirements

### Requirement: QR de pago Bre-B en la confirmación
Tras registrar un pedido, la confirmación MUST mostrar el QR de Bre-B con el total del pedido
y la indicación de enviar el comprobante por WhatsApp, si existe `qr-breb.png`. La web MUST NOT
recibir ni guardar datos o comprobantes de pago.

#### Scenario: Pedido registrado con QR disponible
- **WHEN** el cliente termina un pedido de $38.000
- **THEN** ve el QR, el texto "paga $ 38.000" y el botón de WhatsApp

#### Scenario: Sin imagen
- **WHEN** `qr-breb.png` no existe
- **THEN** el bloque no aparece y el resto de la confirmación no cambia
