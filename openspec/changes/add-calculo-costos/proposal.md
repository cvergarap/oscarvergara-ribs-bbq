# Propuesta: Cálculo de costos y precio de venta por plato

## Por qué
El precio actual ($30.000, Config `precio_plato`) se fijó sin un cálculo escrito. El dueño
quiere saber cuánto cuesta producir un plato (insumos, costos fijos y variables) y qué precio
debe cobrar para ganar lo que se propone, y comparar ese precio con el que cobra hoy.

## Qué cambia
Tres pestañas nuevas en la hoja (privadas, solo para el dueño; **no usan Config**, que es exclusiva de la web), creadas por la función
`configurarCostos()` del Apps Script:
- **Costos_Insumos**: insumo, cantidad comprada, unidad, costo de la compra, para cuántos
  platos rinde y **costo por plato** calculado.
- **Costos_Gastos**: costos **Fijos** y **Variables** con monto y forma de prorrateo
  (por plato, por jornada, mensual, anual) y **costo por plato** calculado.
- **Costos_Resumen**: arriba los **parámetros editables** (modo de ganancia **Porcentaje** o
  **Valor fijo**, el porcentaje o valor, platos por jornada, jornadas por mes, redondeo) y
  debajo, en la misma vista, costo de insumos + fijos + variables por plato, ganancia, **precio
  sugerido**, comparación con el `precio_plato` actual (solo lectura), margen real y resultado
  por jornada. Al cambiar un parámetro el resultado se recalcula al instante.

## Qué no cambia
- La web y el GET/POST públicos: ninguna pestaña `Costos_*` se lee ni se expone. Sin datos
  de clientes en ellas.
- No cambia `precio_plato`: el sugerido es solo una referencia; el dueño decide.

## Impacto
- Capacidad nueva: `costos` (solo hoja + Apps Script; `Code.gs` sube a 1.4.0).
- Requiere ejecutar `configurarCostos` una vez por hoja (DEV primero; PROD a mano).
