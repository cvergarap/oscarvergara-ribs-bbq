# Propuesta: cobro de pedidos desde /gestion con imagen compartible

## Qué
- En `/gestion`, tarjeta "Cobro de un pedido": se escribe el N.º de pedido y el valor, y
  "Generar página de pago" abre `/pago?vista=pagina&total=…&n=…&gestion=1`.
  "Copiar enlace del cliente" copia el mismo enlace **sin** `gestion=1`.
- `/pago` muestra el botón "Compartir imagen" solo con `gestion=1`. Funciona igual que
  "Compartir" en `/compartir`: menú nativo con la PNG en celular; en computador copia la imagen
  al portapapeles; si el dispositivo no puede, no hace nada.
- La imagen lleva el logo y la tarjeta de pago (N.º, valor, QR); el botón "Enviar comprobante"
  no sale en la imagen.

## Decisiones
- `gestion=1` no es un secreto: solo habilita un botón, y la imagen contiene lo mismo que ve el
  cliente. El enlace que se entrega al cliente no lo incluye.
- La generación y el envío de la imagen se extraen de `/compartir` a `lib/compartirImagen.ts`
  para usarlos en ambas páginas.
- No se guarda nada en la hoja ni en el servidor.
