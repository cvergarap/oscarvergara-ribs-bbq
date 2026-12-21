# Propuesta: página de gestión `/gestion` protegida con clave

## Qué
Una página `/gestion` para el dueño, con clave. Versión 1 (solo enlaces): el enlace de
compartir con su QR y el enlace de pago con su QR, cada uno con "Abrir" y "Copiar enlace".
El botón de compartir del pie de la landing se queda donde está.

## Por qué
Reunir en un solo lugar las herramientas del negocio y preparar el terreno para editar datos
desde la web (alcance por planear, tarea 4 del panel).

## Seguridad (decisión: opción A, clave en el Apps Script)
Una clave comprobada solo en el navegador no protege nada, porque el código de la página es
público. Por eso la clave se valida en el servidor:
- La clave vive en las propiedades del script (`CLAVE_GESTION`), nunca en el repositorio, la
  hoja ni el chat. Sin ella configurada, nadie puede entrar.
- `gestion_login` compara en tiempo constante y devuelve un token aleatorio de 2 horas
  guardado en `CacheService`. El navegador lo guarda en `sessionStorage` (se borra al cerrar
  la pestaña).
- Tras 5 claves incorrectas se bloquea el ingreso 15 minutos (contador global: el script no
  ve la IP). El bloqueo solo afecta a `/gestion`, no a los pedidos.
- Las acciones `gestion_*` se atienden antes del candado de pedidos para no competir con ellos.
- Toda acción futura que edite la hoja deberá exigir el token en el servidor.
- En la versión 1 los enlaces no son secretos (las páginas de destino son públicas); la clave
  protege la puerta para lo que venga.

## Fuera de esta propuesta
Edición de datos, botón de reseña por WhatsApp, flujo de confirmación del pedido y botón
"QR de pago" del pie van en cambios aparte.
