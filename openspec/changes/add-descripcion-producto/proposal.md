# Propuesta: Descripción del producto editable desde Config

## Por qué
El texto bajo "Costillas BBQ" en la portada ("Costillas BBQ de 570 g aprox. + 120 g de papas a
la francesa rizadas") está fijo en `web/src/config/jornada.ts`: cambiarlo exige tocar código y
publicar. El gramaje o el acompañante pueden cambiar entre jornadas.

## Qué cambia
- Clave nueva en Config: **`descripcion_producto`** (texto libre, máx. 200 caracteres). El
  GET la devuelve y la portada la muestra.
- Si la clave falta o está vacía, el script usa el texto actual por defecto; si la hoja es de
  una versión anterior del script, la web usa `jornada.producto`.
- `configurarHoja()` agrega la clave con el texto actual. Versión del script: 1.5.0.
- Mientras carga el estado, la portada muestra un esqueleto en vez del texto, para que no se
  vea el texto viejo y luego salte al nuevo.
- La portada agrega el punto final solo si el texto no termina ya en puntuación.

## Impacto
- Capacidades: `landing` (portada) y backend. Sin datos de clientes; el texto se muestra como
  texto (React lo escapa), sin HTML.
- Requiere publicar nueva versión del Web App y ejecutar `configurarHoja` una vez.
