# Diseño: cálculo de costos

## Decisiones
- **Solo hoja, fórmulas nativas.** El cálculo vive en fórmulas de Sheets: el dueño ve y
  corrige los números sin tocar código. El script solo crea estructura, validaciones, fórmulas
  y datos de ejemplo.
- **Sin Config.** Los parámetros viven arriba de `Costos_Resumen` (celdas naranja), junto a los
  resultados, para verlos cambiar en vivo. `Config` solo se **lee** para mostrar `precio_plato`.
- **Privacidad.** `construirEstado_` / `doGet` / `doPost` no conocen las pestañas `Costos_*`
  (constante aparte `HOJAS_COSTOS`). No hay endpoint que las lea. Siguen sin mezclarse con
  "Pedidos".
- **Idempotente y sin borrar.** `configurarCostos()` crea lo que falta; no toca celdas con
  contenido. Las fórmulas de columnas calculadas solo se agregan donde la celda está vacía.
  `Costos_Resumen` es 100 % fórmulas y se reescribe siempre (así se corrigen futuras
  versiones). Datos de ejemplo solo si la pestaña se crea nueva, marcados "EJEMPLO".
- **Fórmulas en inglés** (`setFormula`) para que funcionen con cualquier idioma de la hoja.
  Parámetros buscados por clave (`VLOOKUP`), no por posición: se pueden insertar filas.
- Filas calculadas precargadas hasta la fila 200 (`FILAS_COSTOS`).

## Fórmulas
- Insumo: `costo por plato = costo de la compra / platos que rinde`.
- Gasto, según prorrateo (P = platos_por_jornada, J = jornadas_por_mes):
  - Por plato: `monto`
  - Por jornada: `monto / P`
  - Mensual: `monto / (J × P)`
  - Anual: `monto / (12 × J × P)`
- Costo total por plato = insumos + fijos + variables.
- Ganancia: modo **Porcentaje** → `costo total × %` (sobre el costo); modo **Valor fijo** →
  `$` por plato.
- Precio sugerido = costo total + ganancia, redondeado hacia arriba al múltiplo de
  `redondeo_precio` (0 = sin redondeo).
- Comparación: precio actual = `precio_plato` de Config; diferencia, ganancia y margen real
  (sobre el precio) con el precio actual.

## Riesgos
- Si la hoja se renombra o se borran las claves de `Costos_Resumen` o `Config!precio_plato`, las
  fórmulas dan vacío o un aviso (`IFERROR`); `configurarCostos()` reescribe las fórmulas del resumen.
- Los costos mensuales dependen de cuántas jornadas se hagan: se ajusta en parámetros.
