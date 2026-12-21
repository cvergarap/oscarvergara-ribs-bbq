# Delta para Gestión

## ADDED Requirements

### Requirement: Acceso con clave
`/gestion` MUST pedir una clave y MUST comprobarla en el servidor (Apps Script). El script
MUST rechazar todo ingreso si `CLAVE_GESTION` no está configurada, MUST bloquear el ingreso
15 minutos tras 5 claves incorrectas y MUST entregar un token aleatorio con vigencia de 2 horas.

#### Scenario: Clave correcta
- **WHEN** la persona escribe la clave correcta
- **THEN** el servidor devuelve un token y la página muestra los enlaces

#### Scenario: Clave incorrecta repetida
- **WHEN** se envían 5 claves incorrectas seguidas
- **THEN** el servidor responde BLOQUEADO durante 15 minutos, incluso con la clave correcta

#### Scenario: Pedidos no se ven afectados
- **WHEN** el ingreso a gestión está bloqueado
- **THEN** el formulario de pedidos sigue funcionando

### Requirement: Contenido de la versión 1
Con sesión válida, `/gestion` MUST mostrar el enlace de compartir y el de pago, cada uno con
su QR, "Abrir" y "Copiar enlace", y MUST ofrecer "Cerrar sesión".
La página MUST ser `noindex` y MUST NOT mostrar datos de clientes.

#### Scenario: Sin backend
- **WHEN** la web está en modo WhatsApp (sin `VITE_APPS_SCRIPT_URL`)
- **THEN** `/gestion` indica que requiere el modo completo y no muestra el formulario
