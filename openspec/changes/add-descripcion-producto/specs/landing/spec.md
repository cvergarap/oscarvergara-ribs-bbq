# Delta para Landing

## ADDED Requirements

### Requirement: Descripción del producto configurable
La portada MUST mostrar bajo el título el texto de `descripcion_producto` de Config. Si está
vacío o falta, MUST mostrar el texto por defecto. El texto MUST limpiarse (sin caracteres de
control) y limitarse a 200 caracteres en el servidor.

#### Scenario: El dueño cambia el texto
- **WHEN** edita `descripcion_producto` en Config y recarga la web
- **THEN** la portada muestra el texto nuevo sin publicar código

#### Scenario: Clave vacía
- **WHEN** `descripcion_producto` está vacía
- **THEN** la portada muestra "Costillas BBQ de 570 g aprox. + 120 g de papas a la francesa rizadas"
