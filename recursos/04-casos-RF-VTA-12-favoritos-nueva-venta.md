# Casos de prueba — RF-VTA-12 Productos favoritos en Nueva Venta

Origen: `recursos/02-ers-RF-VTA-12-favoritos-nueva-venta.md` (ERS v1.1), historia `recursos/01-historia-favoritos-nueva-venta.md` v1.2 y diseño `recursos/03-diseno-RF-VTA-12-favoritos-nueva-venta.md` (con las 4 decisiones aprobadas).
Técnicas: partición de equivalencia y valores límite (número de favoritos 0, 1, 4, 5 y 6; cantidades; estados activo/inactivo; permisos).
Todos los datos son ficticios (documento simulado para la demo de la Hackathon de IA).

## Datos de prueba (ficticios)

| Elemento | Valor |
|---|---|
| Empresa | Minimarket Demo S.A.C. (cliente ficticio) |
| Sucursales | Sucursal Demo Centro (SDC), Sucursal Demo Norte (SDN) |
| Usuarios | `cajero.demo1` (Cajero Demo Uno) y `cajero.demo2` (Cajero Demo Dos), ambos con `CrearFactura`, `CrearBoleta` y `PuntoDeVenta`, y habilitados en SDC y SDN. `usuario.sinventas` (Usuario Demo Sin Ventas): sin `CrearFactura` ni `CrearBoleta`. `cajero.boleta` (Cajero Demo Boleta): solo `CrearBoleta` (más lo necesario para buscar, ver R-1 del diseño). `cajero.factura` (Cajero Demo Factura): solo `CrearFactura`. |
| Productos activos | P1 Azúcar Demo 1 kg (S/ 4.50), P2 Arroz Demo 5 kg (S/ 22.00), P3 Aceite Demo 1 L (precio de lista S/ 9.90 con 10 % de descuento en la lista de precios), P4 Pan Demo bolsa (S/ 6.00), P5 Gaseosa Demo 500 ml (S/ 2.50), P6 Fideos Demo 500 g (S/ 3.20), P7 Leche Demo 400 g (S/ 4.10) |
| Producto sin precio en SDN | P8 Galleta Demo (tiene precio en SDC, no en la lista de SDN) |
| Productos para estado | P9 Detergente Demo (se desactivará y reactivará durante las pruebas) |
| Ids inválidos | `0`, `-1` y `999999` (inexistente) |

Convención: "marcar" = pulsar la estrella de un producto en el buscador de artículos del formulario Nueva Venta (módulo Ventas). "Barra" = barra de favoritos de ese formulario. Salvo que se indique otra cosa, las pruebas se hacen en SDC con `cajero.demo1` y partiendo de 0 favoritos.

## Casos

### RF-VTA-12.1 — Barra: contenido, orden y estado vacío

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| ★ CP-001 | `cajero.demo1` con favoritos P1, P2 y P3 (todos activos). | 1. Iniciar sesión. 2. Ir a Ventas y pulsar "Nueva Venta". | P1, P2, P3 | La barra muestra exactamente P1, P2 y P3 como botones. | Alta | RF-VTA-12.1 |
| CP-002 | `cajero.demo1` sin favoritos. | 1. En Nueva Venta, marcar en este orden: P5, P3, P1. 2. Cerrar y volver a abrir Nueva Venta. | P5, P3, P1 (orden de marcado distinto del alfabético) | La barra los muestra en el orden de marcado: P5, P3, P1 (no alfabético). | Alta | RF-VTA-12.1 |
| CP-003 | `cajero.demo1` sin favoritos. | 1. Abrir Nueva Venta. | 0 favoritos | La barra muestra el mensaje "Aún no tienes favoritos. Márcalos con la estrella desde el buscador." y ningún botón de producto. | Alta | RF-VTA-12.1 |

### RF-VTA-12.2 — Marcar y desmarcar con la estrella

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| ★ CP-004 | `cajero.demo1` sin favoritos. | 1. Abrir Nueva Venta. 2. En una fila de artículo, escribir "Azúcar". 3. Pulsar la estrella de P1. | P1; 0 → 1 favorito | P1 aparece en la barra; la estrella de P1 queda marcada; el mensaje de estado vacío desaparece. | Alta | RF-VTA-12.2 |
| CP-005 | `cajero.demo1` con P1 como favorito. | 1. Abrir Nueva Venta. 2. Buscar "Azúcar". 3. Pulsar la estrella de P1 (desmarcar). | P1; 1 → 0 favoritos | P1 sale de la barra; la barra vuelve a mostrar el mensaje de estado vacío; la estrella queda sin marcar. | Alta | RF-VTA-12.2 |
| CP-006 | `cajero.demo1` con P1 favorito y P2 no. | 1. Buscar "a" en una fila de artículo con resultados para P1 y P2. | P1 (favorito), P2 (no favorito) | La estrella de P1 se ve marcada y la de P2 sin marcar. | Media | RF-VTA-12.2 |
| CP-007 | `cajero.demo1` en Nueva Venta con el desplegable de resultados abierto para P1. | 1. Pulsar la estrella de P1 (no el nombre). | P1 | El producto NO se agrega a la venta, el desplegable NO se cierra y la estrella cambia de estado. | Media | RF-VTA-12.2 |
| CP-008 | `cajero.demo1` con P1 como favorito (también visible en otra pestaña del navegador con estado anterior). | 1. Desde la pestaña desactualizada, marcar P1 de nuevo (equivale a repetir la petición). | P1 ya favorito | El sistema responde sin error y sin duplicar: sigue habiendo un único P1 en la barra. | Media | RF-VTA-12.2 |
| CP-009 | Sesión de `cajero.demo1` con token válido. | 1. Llamar `POST /api/v1/ventas/favoritos` con `{ "idArticulo": 0 }`. 2. Repetir con `-1`. | `0` y `-1` | Ambas respuestas son `400` por validación; no se crea ningún favorito. | Media | RF-VTA-12.2 |
| CP-010 | Sesión de `cajero.demo1` con token válido. | 1. Llamar `POST /api/v1/ventas/favoritos` con un id inexistente. | `999999` | Respuesta `404` (artículo no disponible); no se crea ningún favorito. | Media | RF-VTA-12.2 |

### RF-VTA-12.3 — Límite de 5 favoritos

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| CP-011 | `cajero.demo1` con 4 favoritos: P1, P2, P3, P4. | 1. Marcar P5. | 4 → 5 favoritos (límite superior permitido) | P5 se agrega; la barra muestra 5 favoritos; no aparece mensaje de máximo. | Alta | RF-VTA-12.3 |
| ★ CP-012 | `cajero.demo1` con 5 favoritos: P1 a P5. | 1. Intentar marcar P6. | 5 favoritos + intento del sexto | Se muestra el mensaje "Máximo 5 favoritos. Quita uno para agregar otro."; P6 no se agrega; la barra sigue con P1 a P5 sin cambios y la estrella de P6 queda sin marcar. | Alta | RF-VTA-12.3 |
| CP-013 | `cajero.demo1` con 5 favoritos: P1 a P5. | 1. Desmarcar P3 (queda con 4). 2. Marcar P6. | 5 → 4 → 5 | Tras desmarcar P3, marcar P6 se permite sin mensaje; la barra queda con P1, P2, P4, P5 y P6 (P6 al final). | Media | RF-VTA-12.3 |
| CP-014 | `cajero.demo1` con 5 favoritos: P1 a P5. | 1. Llamar `POST /api/v1/ventas/favoritos` con `{ "idArticulo": <P6> }`. | P6 | Respuesta `409`; el cuerpo trae la descripción exacta "Máximo 5 favoritos. Quita uno para agregar otro."; P6 no se guarda. | Alta | RF-VTA-12.3 |
| CP-015 | `cajero.demo1` con 4 favoritos, con Nueva Venta abierta en dos pestañas con la misma lista. | 1. En la pestaña A marcar P5 y, a la vez (o en menos de un segundo), en la pestaña B marcar P6. | 4 favoritos; P5 y P6 simultáneos | Solo uno de los dos se agrega; el otro recibe el mensaje de máximo; el usuario nunca queda con más de 5 favoritos al recargar. | Media | RF-VTA-12.3 |

### RF-VTA-12.4 — Por usuario, persistentes y comunes a todas las sucursales

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| ★ CP-016 | `cajero.demo1` con favoritos P1, P2, P3 en ese orden. | 1. Cerrar sesión. 2. Iniciar sesión de nuevo. 3. Abrir Nueva Venta. | P1, P2, P3 | La barra muestra P1, P2 y P3 en el mismo orden. | Alta | RF-VTA-12.4 |
| CP-017 | `cajero.demo1` con favoritos P1, P2, P3 en un equipo. | 1. En otro equipo o navegador, iniciar sesión con el mismo usuario. 2. Abrir Nueva Venta. | P1, P2, P3 | La barra muestra los mismos favoritos (no dependen del navegador). | Media | RF-VTA-12.4 |
| CP-018 | `cajero.demo1` con favoritos P1, P2; `cajero.demo2` con favoritos P5, P6. | 1. Con `cajero.demo1` abrir Nueva Venta. 2. Cerrar sesión. 3. Con `cajero.demo2` abrir Nueva Venta. 4. Con `cajero.demo2` desmarcar P5. 5. Con `cajero.demo1` abrir Nueva Venta. | P1, P2 / P5, P6 | `cajero.demo1` ve solo P1 y P2; `cajero.demo2` ve solo P5 y P6; el cambio de `cajero.demo2` no altera la barra de `cajero.demo1`. | Alta | RF-VTA-12.4 |
| CP-019 | `cajero.demo1` con favoritos P1, P2 (ambos con precio en SDC y SDN). | 1. Abrir Nueva Venta en SDC. 2. Cambiar a SDN. 3. Abrir Nueva Venta en SDN. | P1, P2 | La barra muestra los mismos favoritos y en el mismo orden en ambas sucursales. | Alta | RF-VTA-12.4 |
| CP-020 | `cajero.demo1` con favoritos P1 y P8 (P8 sin precio en SDN). | 1. Abrir Nueva Venta en SDN. 2. Observar P8 en la barra. 3. Hacer clic en P8. 4. Marcar 3 productos más en SDN (llega a 5 favoritos) e intentar un sexto. | P8; 2 favoritos | P8 se ve deshabilitado con la nota "Sin precio en esta sucursal"; el clic no agrega nada a la venta; P8 sigue guardado y cuenta para el límite de 5 (el sexto favorito recibe el mensaje de máximo). | Media | RF-VTA-12.4 |

### RF-VTA-12.5 — Agregar a la venta desde un favorito

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| CP-021 | `cajero.demo1` con P1 como favorito; venta nueva sin líneas con producto. | 1. Hacer clic en P1 en la barra. | P1; cantidad inicial 0 | Se agrega una línea con P1 y cantidad 1, con su precio de lista. | Alta | RF-VTA-12.5 |
| ★ CP-022 | Venta con P1 en una línea con cantidad 2. | 1. Hacer clic en P1 en la barra. | P1; N = 2 | La misma línea pasa a cantidad 3; no se crea una línea repetida; la venta sigue con una sola línea de P1. | Alta | RF-VTA-12.5 |
| CP-023 | Venta vacía (sin productos). | 1. Hacer clic 3 veces seguidas en P1 en la barra. | 3 clics | La venta tiene una sola línea de P1 con cantidad 3. | Alta | RF-VTA-12.5 |
| CP-024 | `cajero.demo1` con P3 favorito (precio de lista S/ 9.90 con 10 % de descuento). Segunda venta nueva en blanco. | 1. En la venta A agregar P3 con el buscador (cantidad 1). 2. En la venta B agregar P3 con el clic en el favorito. 3. Comparar ambas líneas. | P3 | Ambas líneas son idénticas: unidad, precio unitario de lista (S/ 9.90), descuento (S/ 0.99), tipo de afectación IGV y total, y cumplen las mismas validaciones. | Alta | RF-VTA-12.5 |
| CP-025 | Venta vacía; P1 como favorito. | 1. Hacer clic 25 veces seguidas en P1 (sin recargar). | 25 clics (cantidad alta) | La línea llega a cantidad 25 sin que el favorito imponga un tope propio adicional. Cualquier rechazo debe provenir de las mismas validaciones del buscador. | Media | RF-VTA-12.5 |
| CP-026 | Venta con P1 en una línea cuya cantidad se editó a mano a 2.5. | 1. Hacer clic en P1 en la barra. | Cantidad 2.5 | La cantidad pasa a 3.5 en la misma línea y el descuento y el total se recalculan. | Baja | RF-VTA-12.5 |
| CP-027 | Venta nueva que muestra una fila de artículo vacía; P1 favorito. | 1. Hacer clic en P1 en la barra. | Fila vacía + P1 | P1 ocupa la fila vacía (no queda una fila en blanco adicional) con cantidad 1. | Baja | RF-VTA-12.5 |

### RF-VTA-12.6 — Productos desactivados y reactivados

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| ★ CP-028 | `cajero.demo1` con favoritos P1 y P9 (activos). | 1. Un administrador desactiva P9. 2. `cajero.demo1` abre Nueva Venta. | P9 desactivado | La barra muestra solo P1; P9 no aparece. | Alta | RF-VTA-12.6 |
| CP-029 | `cajero.demo1` con 5 favoritos: P1, P2, P3, P4 y P9. | 1. Un administrador desactiva P9. 2. `cajero.demo1` abre Nueva Venta (barra con 4). 3. Marcar P5. | 5 con uno desactivado | P5 se agrega sin mostrar el mensaje de máximo; la barra queda con 5 productos activos. | Alta | RF-VTA-12.6 |
| CP-030 | Caso CP-028 ejecutado (P9 purgado de favoritos). | 1. Un administrador reactiva P9. 2. `cajero.demo1` abre Nueva Venta. 3. Verificar la barra. 4. Marcar P9 de nuevo con la estrella. | P9 reactivado | Tras reactivar, P9 NO aparece en la barra; solo reaparece después de que el cajero lo marque otra vez. | Alta | RF-VTA-12.6 |
| CP-031 | P9 desactivado. | 1. Llamar `POST /api/v1/ventas/favoritos` con el id de P9. | P9 inactivo | Respuesta `404` (artículo no disponible); P9 no se guarda. | Media | RF-VTA-12.6 |

### RF-VTA-12.7 — Alcance acotado

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| ★ CP-032 | `cajero.demo1` con favoritos P1, P2. | 1. Ir a Pedidos y abrir "Nuevo Pedido". | P1, P2 | No aparece la barra de favoritos ni la estrella en el buscador de artículos. | Alta | RF-VTA-12.7 |
| CP-033 | `cajero.demo1` con favoritos P1, P2 y acceso a Restaurantes. | 1. Ir a Restaurantes y abrir una nueva orden. | P1, P2 | No aparece la barra de favoritos ni la estrella. | Alta | RF-VTA-12.7 |
| CP-034 | `cajero.demo1` con favoritos P1, P2. | 1. Ir a Punto de Venta (POS). | P1, P2 | No aparece la barra de favoritos ni la estrella en el buscador del POS. | Alta | RF-VTA-12.7 |
| CP-035 | `cajero.demo1` con favoritos P1, P2 y una venta existente. | 1. En Ventas, abrir una venta existente en modo edición. | P1, P2 | El formulario de edición no muestra la barra de favoritos. | Media | RF-VTA-12.7 |

### RF-VTA-12.8 — Acceso sin permiso nuevo

| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
|---|---|---|---|---|---|---|
| CP-036 | `cajero.boleta` (solo `CrearBoleta`, **sin** `PuntoDeVenta`). | 1. Abrir Nueva Venta. 2. Marcar P1. 3. Ver la barra. 4. Desmarcar P1. | P1 | Puede buscar, ver la barra, marcar y desmarcar. Si la búsqueda responde 403, el caso **falla** (Bug 13978). | Alta | RF-VTA-12.8 |
| ★ CP-037 | `cajero.factura` (solo `CrearFactura`, **sin** `PuntoDeVenta`). | 1. Abrir Nueva Venta. 2. Marcar P1. 3. Ver la barra. 4. Desmarcar P1. | P1 | Puede ver la barra, marcar y desmarcar. | Alta | RF-VTA-12.8 |
| CP-038 | `usuario.sinventas` (sin `CrearFactura` ni `CrearBoleta`). | 1. Llamar `GET`, `POST` y `DELETE /api/v1/ventas/favoritos`. | P1 | Las tres llamadas responden `403`; no hay botón "Nueva Venta" en Ventas. | Media | RF-VTA-12.8 |
| CP-039 | Usuario administrador de permisos. | 1. Consultar el catálogo de permisos (pantalla de Permisos o `GET /api/v1/auth/permisos`). 2. Buscar un permiso relacionado con favoritos. | Catálogo de permisos | No existe ningún permiso nuevo para favoritos; el catálogo no cambió respecto a la versión anterior. | Baja | RF-VTA-12.8 |
| CP-040 (pendiente de confirmar) | `cajero.factura` (solo `CrearFactura`, sin `PuntoDeVenta`). | 1. Llamar `GET /api/v1/articulos-venta?descripcion=az`. | Texto "az" | Responde `200` con resultados; no `403`. | Alta | RF-VTA-12.8 |
| CP-041 (pendiente de confirmar) | `usuario.sinventas` (sin `PuntoDeVenta`, `CrearFactura` ni `CrearBoleta`). | 1. Llamar `GET /api/v1/articulos-venta?descripcion=az`. | Texto "az" | Responde `403`: el buscador no se abre a usuarios sin ninguno de los tres permisos. | Media | RF-VTA-12.8 |

## Cobertura

### Verificación regla ERS → casos

| Regla | Casos | Estado |
|---|---|---|
| RF-VTA-12.1 | CP-001, CP-002, CP-003 | Cubierta |
| RF-VTA-12.2 | CP-004, CP-005, CP-006, CP-007, CP-008, CP-009, CP-010 | Cubierta |
| RF-VTA-12.3 | CP-011, CP-012, CP-013, CP-014, CP-015 | Cubierta |
| RF-VTA-12.4 | CP-016, CP-017, CP-018, CP-019, CP-020 | Cubierta |
| RF-VTA-12.5 | CP-021, CP-022, CP-023, CP-024, CP-025, CP-026, CP-027 | Cubierta |
| RF-VTA-12.6 | CP-028, CP-029, CP-030, CP-031 | Cubierta |
| RF-VTA-12.7 | CP-032, CP-033, CP-034, CP-035 | Cubierta |
| RF-VTA-12.8 | CP-036, CP-037, CP-038, CP-039, CP-040, CP-041 | Cubierta |

**Resultado de la verificación: las 8 reglas tienen al menos un caso. Ninguna regla queda sin caso.**

Total: 39 casos. Por prioridad: Alta 23, Media 13, Baja 3.

### Suite de demo (★)

Ocho casos, uno por regla, todos de prioridad Alta y con resultado visible en pantalla. Están marcados con ★ en las tablas de arriba.

| Regla | Caso ★ | Qué se ve en pantalla |
|---|---|---|
| RF-VTA-12.1 | CP-001 | La barra con P1, P2 y P3 al abrir Nueva Venta |
| RF-VTA-12.2 | CP-004 | Al pulsar la estrella, P1 aparece en la barra |
| RF-VTA-12.3 | CP-012 | El mensaje "Máximo 5 favoritos. Quita uno para agregar otro." al intentar el sexto |
| RF-VTA-12.4 | CP-016 | Los mismos favoritos y orden tras cerrar sesión y volver a entrar |
| RF-VTA-12.5 | CP-022 | Un clic en el favorito sube la cantidad de 2 a 3 en la misma línea |
| RF-VTA-12.6 | CP-028 | El producto desactivado desaparece de la barra |
| RF-VTA-12.7 | CP-032 | Pedidos no muestra la barra ni la estrella |
| RF-VTA-12.8 | CP-037 | Un usuario con solo `CrearFactura` ve y usa la barra |

Criterio de elección: de cada regla se tomó un caso Alta con resultado directamente visible. En RF-VTA-12.6, CP-028 exige que un administrador desactive el producto en otra pantalla antes de abrir Nueva Venta.

### Cobertura por escenario de la historia (v1.2)

| Escenario de la historia | Casos |
|---|---|
| CA-1.a, CA-1.b, CA-1.c | CP-001; CP-002; CP-003 |
| CA-2.a, CA-2.b | CP-004; CP-005 |
| CA-3.a, CA-3.b | CP-011; CP-012, CP-014 |
| CA-4.a, CA-4.b, CA-4.c | CP-016, CP-017; CP-018; CP-019, CP-020 |
| CA-5.a, CA-5.b, CA-5.c, CA-5.d | CP-021; CP-022; CP-023; CP-024, CP-025 |
| CA-6.a, CA-6.b, CA-6.c | CP-028; CP-029; CP-030 |
| CA-7.a, CA-7.b | CP-032, CP-033; CP-034 |
| CA-8 | CP-036, CP-037, CP-038 |

## Notas y límites de estos casos

- **Brecha conocida R-4 (purga al leer):** si un producto se desactiva y se reactiva sin que el usuario abra Nueva Venta entre ambos momentos, el favorito sobrevive. No se diseñó un caso que exija otro comportamiento porque la decisión aprobada acepta esa brecha. CP-030 cubre el flujo normal (el usuario abre Nueva Venta entre medias).
- **Favorito sin precio en la sucursal (CP-020):** viene de la decisión 2 del diseño, no del acta; el texto "Sin precio en esta sucursal" lo aprobó el equipo.
- **Barra solo en creación (CP-035):** viene de la decisión 3 del diseño.
- **Sin conexión:** el diseño indica que la barra no se muestra sin conexión (R-9), pero el ERS no tiene una regla para ello. No se incluyó caso para no inventar un requisito.
- **Permiso del buscador (R-1, Bug 13978):** desde el 29/12/2026 (decisión 5 del diseño, **pendiente de confirmar** con Andrea; CP-040 y CP-041 también) un 403 en la búsqueda con solo `CrearBoleta`/`CrearFactura` es un **fallo** de RF-VTA-12.8, no una observación. CP-040 y CP-041 verifican el permiso del buscador directamente en la API.
