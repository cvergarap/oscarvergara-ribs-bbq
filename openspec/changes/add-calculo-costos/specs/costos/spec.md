# Delta para Costos

## ADDED Requirements

### Requirement: Pestañas de costos
`configurarCostos()` MUST crear las pestañas `Costos_Insumos`, `Costos_Gastos` y
`Costos_Resumen` (con los parámetros arriba; sin usar `Config`) si no existen, con encabezados, validaciones y
fórmulas, sin borrar ni sobrescribir celdas con contenido.

#### Scenario: Primera ejecución
- **WHEN** se ejecuta `configurarCostos()` en una hoja sin pestañas de costos
- **THEN** se crean las tres con datos de ejemplo marcados "EJEMPLO"

#### Scenario: Ejecución repetida
- **WHEN** se ejecuta de nuevo con datos reales ingresados
- **THEN** los datos no cambian y solo se agregan fórmulas o claves que falten

### Requirement: Costo por plato de insumos y gastos
Cada insumo MUST mostrar `costo / platos que rinde`. Cada gasto MUST mostrar su costo por
plato según el prorrateo (Por plato, Por jornada, Mensual, Anual) y su tipo (Fijo/Variable).

#### Scenario: Gasto mensual
- **WHEN** un gasto Fijo de 120.000 es Mensual, con 20 platos por jornada y 4 jornadas al mes
- **THEN** su costo por plato es 1.500

### Requirement: Ganancia y precio sugerido
El precio sugerido MUST ser costo total por plato + ganancia, donde la ganancia sale del modo
elegido en `Costos_Resumen` (Porcentaje sobre el costo, o Valor fijo por plato), redondeado
hacia arriba según `redondeo_precio`. El resumen MUST compararlo con `precio_plato` de Config.

#### Scenario: Modo porcentaje
- **WHEN** el costo total es 10.000, el modo es Porcentaje y el valor 30 %
- **THEN** la ganancia es 3.000 y el precio sugerido 13.000

#### Scenario: Modo valor fijo
- **WHEN** el modo es Valor fijo con 8.000
- **THEN** el precio sugerido es costo total + 8.000

### Requirement: Privacidad
Ningún endpoint (GET/POST) MUST leer ni devolver las pestañas `Costos_*`, y estas MUST NOT
contener datos de clientes.

#### Scenario: GET público
- **WHEN** la web consulta el estado
- **THEN** la respuesta no incluye ningún dato de costos
