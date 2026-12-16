# Cálculo de costos y precio de venta

Tres pestañas privadas en la hoja de Google Sheets para saber cuánto cuesta un plato y a
cuánto venderlo. **No usan `Config`** (esa es de la web) y la web nunca las lee: no salen en
el GET ni se mezclan con "Pedidos". Especificación: `openspec/changes/add-calculo-costos/`.

## Crear las pestañas (una vez por hoja)
1. Abre la hoja > **Extensiones > Apps Script**.
2. Elige la función `configurarCostos` y pulsa **Ejecutar** (acepta permisos la primera vez).
3. Aparecen `Costos_Resumen`, `Costos_Insumos` y `Costos_Gastos` (pestañas naranja), con
   datos de **EJEMPLO**. Bórralos y escribe los tuyos.

Se puede ejecutar de nuevo sin riesgo: no borra lo que escribiste; solo repone fórmulas o
listas que falten. En DEV el código se sube con `clasp push` (ver `docs/ambientes.md`);
en PROD se copia `Code.gs` a mano y se publica "Nueva versión" (`docs/despliegue-apps-script.md`).
Después de actualizar el script, ejecuta `configurarCostos` una vez.

## Cómo usarlas
**Costos_Insumos** — una fila por insumo: nombre, cantidad comprada, unidad (lista), costo de
la compra y **para cuántos platos rinde**. La columna gris calcula `costo / platos`.

**Costos_Gastos** — una fila por gasto: concepto, **Tipo** (Fijo o Variable), monto y
**Prorrateo**, que dice cómo se reparte entre platos:

| Prorrateo | Costo por plato |
|---|---|
| Por plato | monto |
| Por jornada | monto ÷ platos por jornada |
| Mensual | monto ÷ (jornadas por mes × platos por jornada) |
| Anual | monto ÷ (12 × jornadas por mes × platos por jornada) |

**Costos_Resumen** — arriba, los **parámetros** (celdas naranja) y abajo los resultados;
al cambiar un parámetro todo se recalcula al instante:
- **Modo de ganancia**: `Porcentaje` (sobre el costo) o `Valor fijo` ($ por plato).
- Porcentaje, valor fijo, platos por jornada, jornadas por mes y redondeo del precio.
- Resultado: costo de insumos + fijos + variables = **costo total por plato**; + ganancia =
  **precio sugerido** (redondeado hacia arriba).
- Comparación con el precio actual (`precio_plato` de Config, solo lectura): diferencia,
  ganancia y margen reales, un diagnóstico y el resultado por jornada. Si decides cambiar el
  precio de venta, se hace en Config; el resumen nunca lo modifica.

## Ejemplo (datos de muestra)
Insumos 20.025 + fijos 2.250 + variables 4.000 = **26.275** por plato; ganancia 30 % = 7.883;
precio sugerido **34.200** (redondeo a 100).

## Notas
- Las columnas calculadas (gris) y los resultados avisan si intentas editarlos.
- Hay fórmulas precargadas hasta la fila 200 en Insumos y Gastos.
- Los costos fijos mensuales dependen de cuántas jornadas hagas: ajusta "Jornadas por mes".
- Estas pestañas tienen costos del negocio: no compartir la hoja con nadie fuera del dueño.
