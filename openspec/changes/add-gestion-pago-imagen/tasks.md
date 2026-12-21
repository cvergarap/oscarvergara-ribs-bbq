## 1. Implementación
- [x] 1.1 `lib/compartirImagen.ts` (hook de la imagen y envío) y `PaginaCompartir` lo usa
- [x] 1.2 `PaginaPago`: botón "Compartir imagen" solo con `gestion=1`; el botón de comprobante no sale en la imagen
- [x] 1.3 `PaginaGestion`: tarjeta "Cobro de un pedido" (N.º y valor, validación, copiar enlace del cliente)

## 2. Pruebas
- [x] 2.1 Build y lint sin errores
- [x] 2.2 Navegador: sin `gestion=1` no hay botón; con `gestion=1` sí; el enlace copiado no lleva `gestion=1`
- [x] 2.3 PNG revisado: logo, N.º, valor y QR; sin botón de WhatsApp
- [ ] 2.4 En celular real, "Compartir imagen" abre el menú nativo
