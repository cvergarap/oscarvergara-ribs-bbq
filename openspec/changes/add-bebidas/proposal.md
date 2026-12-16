# Propuesta: Elegir bebida en el pedido

## Por qué
Cada plato incluye una bebida (Coca-Cola Zero o Coca-Cola Tradicional). Hay que saber cuál
quiere cada cliente para alistar el pedido.

## Qué cambia
- **Chips de bebida** bajo las salsas, con contador: el cliente reparte hasta **una bebida por
  plato** entre las opciones (puede combinarlas). Con 2 platos puede llevar 2 Zero, 2
  Tradicional, 1 y 1, o menos. Si quita platos, las bebidas sobrantes se recortan solas.
- **Incluida en el precio:** no cambia el total. Su costo va en `Costos_Insumos`.
- **Pestaña nueva `Bebidas`** (Nombre, Activa): las opciones se editan en la hoja. Si está
  vacía, el formulario no ofrece bebidas.
- **Columna opcional `Bebidas`** en "Pedidos" (ej.: "Coca-Cola Zero x1, Coca-Cola Tradicional
  x1"). Aparece en la confirmación y en el mensaje de WhatsApp.
- El servidor valida: bebida existente y activa, cantidades enteras y total ≤ platos.
  Script 1.7.0; `configurarHoja()` crea la pestaña y la columna.

## Fuera de alcance
- Bebidas con precio aparte (hoy van incluidas).
- Control de inventario de bebidas.
