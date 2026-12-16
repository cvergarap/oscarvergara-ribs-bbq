# Delta para Landing

## ADDED Requirements

### Requirement: Página para compartir
La web MUST ofrecer `/compartir` con un afiche (logo, título, salsas, invitación a pedir y un
QR) y el pie de la landing MUST enlazarla. El QR MUST apuntar al origen actual de la web.

#### Scenario: Escanear el QR
- **WHEN** una persona escanea el QR del afiche
- **THEN** abre la landing de pedidos en `/?ref=qr`

#### Scenario: Captura limpia
- **WHEN** el dueño toma una captura del afiche
- **THEN** los botones de compartir y copiar no forman parte del afiche
