# RF-VTA-12 — Productos favoritos en el formulario Nueva Venta

| Campo | Valor |
|---|---|
| Código | RF-VTA-12 |
| Descripción | El sistema debe permitir a cada usuario con acceso al formulario Nueva Venta mantener hasta 5 productos favoritos, mostrarlos en una barra de acceso rápido dentro de ese formulario y agregarlos a la venta con un solo clic, para reducir el tiempo de búsqueda de productos en caja en horas punta. |
| Módulo | Ventas (formulario Nueva Venta) |
| Prioridad | Alta. El cliente lo solicitó por las colas que se forman en caja en horas punta. |
| Origen | Acta de reunión N.º 012-2026 (20/11/2026), acuerdos A-1 a A-6 y pendientes P-1 a P-3 resueltos con el cliente. Historia de usuario `recursos/01-historia-favoritos-nueva-venta.md` v1.2. Cliente ficticio: Minimarket Demo S.A.C. (documento simulado para la demo de la Hackathon de IA). |

## Reglas

- **RF-VTA-12.1 Barra de favoritos: contenido, orden y estado vacío.** El formulario Nueva Venta del módulo Ventas debe mostrar una barra con los productos activos marcados como favoritos por el usuario, en el orden en que los agregó. Si el usuario no tiene favoritos, la barra debe mostrar el mensaje "Aún no tienes favoritos. Márcalos con la estrella desde el buscador."
- **RF-VTA-12.2 Marcar y desmarcar con la estrella.** El buscador de productos del formulario Nueva Venta debe ofrecer una estrella por producto que permita al usuario marcarlo como favorito o desmarcarlo. Al marcar, el producto debe agregarse a la barra; al desmarcar, debe salir de la barra y liberar su espacio.
- **RF-VTA-12.3 Límite de 5 favoritos.** El sistema debe permitir como máximo 5 favoritos por usuario. Si el usuario ya tiene 5 e intenta marcar otro, el sistema debe mostrar el mensaje "Máximo 5 favoritos. Quita uno para agregar otro.", no agregar el producto y dejar sus favoritos sin cambios. Con 4 favoritos debe permitir agregar el quinto.
- **RF-VTA-12.4 Favoritos por usuario, persistentes y comunes a todas las sucursales.** Los favoritos deben pertenecer a cada usuario y no ser visibles para otros usuarios. Deben conservarse al cerrar sesión y volver a iniciarla, y deben ser los mismos en todas las sucursales donde el usuario trabaje.
- **RF-VTA-12.5 Agregar a la venta desde un favorito.** Al hacer clic en un favorito, el sistema debe agregar el producto a la venta con cantidad 1. Si el producto ya está en la venta, debe sumar 1 a la cantidad de la misma línea sin crear una línea repetida, incluso con clics repetidos. Debe aplicar las mismas validaciones que al agregar el producto desde el buscador, sin validaciones adicionales ni tope extra de cantidad.
- **RF-VTA-12.6 Productos desactivados y reactivados.** Cuando un producto favorito se desactive en el sistema, este debe quitarse automáticamente de los favoritos del usuario, dejar de mostrarse en la barra y liberar su espacio para marcar otro producto. Si el producto se reactiva, no debe volver a los favoritos; el usuario debe marcarlo de nuevo.
- **RF-VTA-12.7 Alcance acotado.** La barra de favoritos debe mostrarse únicamente en el formulario Nueva Venta del módulo Ventas. No debe mostrarse en las pantallas de Pedidos, Restaurantes ni Punto de Venta (POS).
- **RF-VTA-12.8 Acceso sin permiso nuevo.** El sistema no debe requerir un permiso nuevo: cualquier usuario con acceso al formulario Nueva Venta debe poder ver, marcar y desmarcar sus favoritos.

## Trazabilidad a la historia (v1.2)

| Criterio | Regla |
|---|---|
| CA-1 (a, b, c) | RF-VTA-12.1 |
| CA-2 (a, b) | RF-VTA-12.2 |
| CA-3 (a, b) | RF-VTA-12.3 |
| CA-4 (a, b, c) | RF-VTA-12.4 |
| CA-5 (a, b, c, d) | RF-VTA-12.5 |
| CA-6 (a, b, c) | RF-VTA-12.6 |
| CA-7 (a, b) | RF-VTA-12.7 |
| CA-8 | RF-VTA-12.8 |

Cobertura: los 8 criterios de la historia y todos sus escenarios quedan cubiertos por una regla cada uno.

## Fuera de alcance

- Que el supervisor asigne o modifique los favoritos de los cajeros.
- Favoritos en Pedidos, Restaurantes y Punto de Venta (POS).
- Sugerencia automática de favoritos según las ventas.

## Dudas abiertas

- Ninguna.

## Equivalencia con el borrador ERS v1

El borrador adjunto al PBI (`ERS_v1.md`, `historia.md`) usa otra numeración. Esta tabla la relaciona con RF-VTA-12 de esta versión 1.1.

| ERS v1 / HU-001 | RF-VTA-12 | Criterio del PBI | Qué cambió con las respuestas del cliente |
|---|---|---|---|
| RF-001 · CA-01 | 12.1 y 12.2 | CA-1, CA-2 | Orden de alta de la barra; se marca con la estrella del buscador. |
| RF-002 · CA-02 | 12.3 | CA-3 | Texto exacto del aviso del máximo de 5. |
| RF-004 · CA-04 | 12.4 | CA-4 | Los favoritos son iguales en todas las sucursales. |
| RF-003 · CA-03 | 12.5 | CA-5 | Mismas validaciones que el buscador, sin tope extra. |
| RF-005 · CA-05 | 12.6 | CA-6 | El desactivado se quita, libera su espacio y no vuelve al reactivarse. |
| Restricción transversal A-6 | 12.7 | CA-7 | Se confirma que el POS tampoco lleva la barra. |
| No existía | 12.8 | CA-8 | Sin permiso nuevo. |

Atención: `CA-02` de la historia v1 (límite de 5) no es el `CA-2` del PBI (marcar y desmarcar); la numeración de criterios cambió.

## Control de cambios

| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 1 | — | Andrea | Elaboración inicial del ERS a partir del acta 012-2026 (RF-001 a RF-005; adjunto al PBI como `ERS_v1.md`). |
| 1.1 | 26/11/2026 | Andrea | Incorpora el requisito RF-VTA-12 (reglas RF-VTA-12.1 a RF-VTA-12.8) con las respuestas del cliente a las dudas del acta y la historia de usuario v1.2. Prioridad Alta confirmada. |
