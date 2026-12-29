# HU: Productos favoritos en el formulario Nueva Venta

Origen: Acta de reunión N.º 012-2026 — Levantamiento de requerimientos, Punto de Venta Comercial (20/11/2026, virtual). Cliente ficticio: Minimarket Demo S.A.C. Documento simulado para la demo de la Hackathon de IA.
Acuerdos cubiertos: A-1 a A-6. Pendientes P-1, P-2 y P-3 resueltos con el cliente. Dudas D-1 a D-12 resueltas (ver sección Dudas).
Versión: 1.2.

**Como** cajero
**quiero** tener una barra con mis productos favoritos (máximo 5) en el formulario Nueva Venta del módulo Ventas
**para** agregarlos a la venta con un solo clic, sin buscarlos cada vez, y reducir las colas en caja en horas punta.

## Criterios de aceptación

Cada criterio agrupa un comportamiento; sus escenarios (a, b, c…) son verificables por separado.

- **CA-1 Barra de favoritos: contenido, orden y estado vacío.** (A-1, P-1/D-1, D-5, D-7)
  - a) Dado un cajero con favoritos guardados, Cuando abre el formulario Nueva Venta del módulo Ventas, Entonces ve la barra con sus productos activos.
  - b) Dado un cajero con varios favoritos, Cuando abre Nueva Venta, Entonces la barra los muestra en el orden en que los fue agregando.
  - c) Dado un cajero que aún no tiene favoritos, Cuando abre Nueva Venta, Entonces la barra muestra el mensaje "Aún no tienes favoritos. Márcalos con la estrella desde el buscador."

- **CA-2 Marcar y desmarcar favoritos con la estrella.** (P-3/D-3)
  - a) Dado un cajero con menos de 5 favoritos, Cuando marca con la estrella un producto activo en el buscador de productos de Nueva Venta, Entonces el producto se agrega a su barra.
  - b) Dado un cajero con un producto favorito, Cuando lo desmarca con la estrella en el buscador, Entonces el producto sale de su barra y el cajero puede volver a tener hasta 5 favoritos.

- **CA-3 Límite de 5 favoritos y mensaje.** (A-2, D-6)
  - a) Dado un cajero con 4 favoritos, Cuando marca con la estrella un quinto producto, Entonces el sistema lo agrega y el cajero queda con 5 favoritos (valor límite).
  - b) Dado un cajero que ya tiene 5 favoritos, Cuando intenta marcar un sexto producto, Entonces el sistema muestra el mensaje "Máximo 5 favoritos. Quita uno para agregar otro.", no agrega el producto y sus 5 favoritos no cambian.

- **CA-4 Favoritos por usuario, persistentes y válidos en todas las sucursales.** (A-3, P-2/D-2)
  - a) Dado un cajero con favoritos guardados, Cuando cierra sesión y vuelve a iniciar sesión, Entonces sus favoritos siguen en la barra sin cambios.
  - b) Dados dos cajeros con favoritos distintos, Cuando cada uno abre Nueva Venta con su propio usuario, Entonces cada uno ve solo sus favoritos y no los del otro.
  - c) Dado un cajero que trabaja en dos sucursales, Cuando abre Nueva Venta en cualquiera de ellas, Entonces ve los mismos favoritos en ambas.

- **CA-5 Agregar a la venta desde un favorito.** (A-4, D-8, D-9)
  - a) Dada una venta que no contiene el producto favorito, Cuando el cajero hace clic en él, Entonces se agrega una línea con ese producto y cantidad 1.
  - b) Dada una venta que ya contiene el producto favorito con cantidad N, Cuando el cajero hace clic en él, Entonces la cantidad de la misma línea pasa a N+1 y no se crea una línea repetida.
  - c) Dada una venta vacía, Cuando el cajero hace clic 3 veces seguidas en el mismo favorito, Entonces la venta tiene una sola línea de ese producto con cantidad 3.
  - d) Dado un favorito en la barra, Cuando el cajero hace clic para agregarlo, Entonces se aplican las mismas validaciones que al agregar el producto desde el buscador, sin validaciones adicionales ni tope extra de cantidad.

- **CA-6 Productos desactivados y reactivados.** (A-5, D-4, D-12)
  - a) Dado un cajero con un producto favorito, Cuando el producto es desactivado en el sistema, Entonces se quita automáticamente de sus favoritos y deja de mostrarse en la barra.
  - b) Dado un cajero con 5 favoritos, uno de los cuales se desactiva, Cuando intenta marcar otro producto, Entonces el sistema lo agrega sin mostrar el mensaje de máximo (el espacio quedó libre).
  - c) Dado un producto que fue quitado de los favoritos por desactivación, Cuando el producto se reactiva, Entonces no vuelve a la barra; el cajero debe marcarlo de nuevo con la estrella.

- **CA-7 Alcance: solo el formulario Nueva Venta del módulo Ventas.** (A-6, D-5, D-11)
  - a) Dado un cajero con favoritos, Cuando abre las pantallas de Pedidos o de Restaurantes, Entonces no aparece la barra de favoritos.
  - b) Dado un cajero con favoritos, Cuando abre la pantalla Punto de Venta (POS), Entonces no aparece la barra de favoritos.

- **CA-8 Acceso sin permiso nuevo.** (D-10)
  - Dado un usuario con acceso a Nueva Venta y sin ningún permiso adicional, Cuando abre Nueva Venta, Entonces puede ver, marcar y desmarcar sus favoritos; no se requiere un permiso nuevo.

### Correspondencia con la versión 1.1 (ninguna regla se pierde)

| v1.1 | v1.2 | v1.1 | v1.2 |
|---|---|---|---|
| CA-1 | CA-1.a | CA-10 | CA-6.a, CA-6.b, CA-6.c |
| CA-2 | CA-2.a | CA-11 | CA-7.a, CA-7.b |
| CA-3 | CA-3.a | CA-12 | CA-2.b |
| CA-4 | CA-3.b | CA-13 | CA-1.b |
| CA-5 | CA-4.a | CA-14 | CA-4.c |
| CA-6 | CA-4.b | CA-15 | CA-1.c |
| CA-7 | CA-5.a | CA-16 | CA-5.d |
| CA-8 | CA-5.b | CA-17 | CA-8 |
| CA-9 | CA-5.c | | |

## Dudas

Todas resueltas (confirmadas con el cliente):

- D-1 RESUELTA — Orden de los favoritos: el orden en que se agregaron. Aplicado en CA-1.b.
- D-2 RESUELTA — Los favoritos son por usuario y se ven iguales en todas las sucursales. Aplicado en CA-4.
- D-3 RESUELTA — Se marcan y desmarcan con una estrella en el buscador de productos de Nueva Venta. Aplicado en CA-2 y CA-3.
- D-4 RESUELTA — Al desactivarse un producto se quita automáticamente de los favoritos del cajero y libera su espacio. Aplicado en CA-6.a y CA-6.b.
- D-5 RESUELTA — La barra va en el formulario "Nueva Venta" del módulo Ventas. Aplicado en CA-1.a y CA-7.
- D-6 RESUELTA — Mensaje: "Máximo 5 favoritos. Quita uno para agregar otro." Aplicado en CA-3.b.
- D-7 RESUELTA — Sin favoritos se muestra: "Aún no tienes favoritos. Márcalos con la estrella desde el buscador." Aplicado en CA-1.c.
- D-8 RESUELTA — Al agregar desde un favorito se aplican las mismas validaciones que desde el buscador. Aplicado en CA-5.d.
- D-9 RESUELTA — No hay tope adicional de cantidad. Aplicado en CA-5.c y CA-5.d.
- D-10 RESUELTA — No se crea permiso nuevo; cualquier usuario con acceso a Nueva Venta usa sus favoritos. Aplicado en CA-8.
- D-11 RESUELTA — La pantalla Punto de Venta (POS) NO lleva la barra; queda fuera de alcance. Aplicado en CA-7.b.
- D-12 RESUELTA — Al reactivar un producto NO vuelve a favoritos; el cajero debe marcarlo de nuevo. Aplicado en CA-6.c.

## Fuera de alcance

Según acta (sección 7):
- Que el supervisor asigne o modifique favoritos de los cajeros.
- Favoritos en Pedidos y Restaurantes.
- Sugerencia automática de favoritos según las ventas.

Confirmado con el cliente (D-11):
- Favoritos en la pantalla Punto de Venta (POS).

## Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 26/11/2026 | Versión inicial desde el acta 012-2026 (CA-1 a CA-12, dudas D-1 a D-10). |
| 1.1 | 26/11/2026 | Respuestas del cliente a D-1..D-10: ajustados CA-1 a CA-4, CA-10 y CA-12; nuevos CA-13 a CA-17; D-1..D-10 resueltas; abiertas D-11 y D-12. |
| 1.2 | 26/11/2026 | Respuestas a D-11 y D-12 (resueltas). Criterios agrupados de 17 a 8 (CA-1 a CA-8) con escenarios a, b, c…; se agrega el escenario del POS (CA-7.b) y el de reactivación (CA-6.c); POS pasa a fuera de alcance. Se incluye tabla de correspondencia v1.1 → v1.2. |
