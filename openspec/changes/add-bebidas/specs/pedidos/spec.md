# Delta para Pedidos

## ADDED Requirements

### Requirement: Bebida por plato
El formulario MUST ofrecer las bebidas activas de la pestaña "Bebidas" como chips con
contador y MUST NOT permitir más bebidas que platos. El servidor MUST validar el mismo límite
y rechazar bebidas inexistentes o cantidades inválidas. La bebida es opcional y no cambia el
total. Si no hay bebidas activas, MUST NOT mostrarse la sección.

#### Scenario: Dos platos, bebidas combinadas
- **WHEN** el cliente pide 2 platos y elige 1 Zero y 1 Tradicional
- **THEN** el pedido guarda "Coca-Cola Zero x1, Coca-Cola Tradicional x1" y el total no cambia

#### Scenario: Más bebidas que platos
- **WHEN** el cliente pide 1 plato e intenta una segunda bebida
- **THEN** el botón "+" está deshabilitado; si el servidor recibe 2, responde error en `bebidas`

#### Scenario: Quita platos
- **WHEN** tenía 2 platos y 2 bebidas y quita un plato
- **THEN** queda 1 bebida
