# Reporte QA — RF-VTA-12 Productos favoritos en Nueva Venta

Origen: casos `recursos/04-casos-RF-VTA-12-favoritos-nueva-venta.md` (39 casos) sobre el ERS v1.1 (`recursos/02-…`) y el diseño `recursos/03-…`. Work items: PBI 13963; suite de demo 13977 (plan 13975).

## Resumen

| Dato | Valor |
|---|---|
| Fecha | 26/11/2026 (primera pasada) y 27/11/2026 (segunda pasada con la API real y la BD de desarrollo). Actualizado el 29/12/2026. |
| Versión / build | Backend `f5e1fe6` (integrado en `desarrollo` como `2d515ab`, PR 11314). Frontend `f79a9f7` (integrado como `8ba4c9a`, PR 11315). |
| Entorno | API local (`https://localhost:7066`, Development) y servidor de desarrollo del front (`:4200`) contra la BD de desarrollo `dbscopDC`. Navegador: Edge sin ventana. Cuenta administradora del tenant. **No es certificación.** Segunda pasada (27/11): usuarios `administrador` (casos de la suite) y `soportedc`, que solo tiene `CrearFactura` (CP-037); no se usaron los usuarios ficticios de los pasos de los casos. |
| Casos | **39** |
| Pasaron | **31** (19 con evidencia de interfaz, 8 de API, 4 unitarias) |
| Fallaron | **1** (CP-037, Bug 13978, abierto). Además, BUG-001 se encontró en el camino y ya está corregido. |
| No ejecutados | **7** (CP-017, 018, 019, 020, 036, 038, 039) |
| Éxito sobre lo ejecutado | **96.9 %** (31 de 32) |
| Cobertura de ejecución | **82.1 %** (32 de 39) |
| Suite de demo (8 casos) | **7 de 8 Passed** (CP-001, 004, 012, 016, 022, 028, 032) y **1 Failed** (CP-037, Bug 13978). Ninguno Blocked ni sin ejecutar. Resultados registrados en el run 1000752 del plan 13975. |

Criterio: un caso solo figura como **Pasó** si se observaron los resultados esperados con la evidencia indicada. Si falta algún paso o resultado del caso, figura como **No ejecutado**, aunque haya cobertura parcial (se indica en la observación).

## Ejecuciones realizadas

| Ejecución | Resultado | Nota |
|---|---|---|
| `dotnet build` (API) | 0 errores | Compilación completa; 33 advertencias, ninguna de los archivos nuevos. |
| `npm run build` | Compila | Avisa que el bundle inicial supera el presupuesto (3.37 MB frente a 2.00 MB); no se comparó con el estado anterior. |
| `npm test` | **565 de 565** | 65 archivos; 19 pruebas nuevas en `ventas-favoritos.spec.ts`. Un fallo inicial fue del propio test (render previo a agregar una fila), no del producto. |
| API de extremo a extremo | **26 de 26** | La primera pasada dio 24 de 26: los 2 fallos fueron BUG-001. Repetida tras el arreglo: 26 de 26. |
| Concurrencia | **2 de 2** | 10 altas simultáneas con 0 favoritos: 5 aceptadas, 5 con 409, 5 al final. El mismo artículo 5 veces en paralelo: una sola fila. |
| Segunda pasada: pantalla con la API real y la BD | **11 de 11** (script) + 7 casos con Playwright MCP | CP-016, 028, 029, 030, 032, 033, 034 con script `ui-bd.mjs` (151 s en total; restaura favoritos y el `Estado` del artículo al terminar). CP-001, 004, 012, 016, 022, 032 y 037 repetidos con capturas del MCP en `recursos/evidencias/capturas/mcp-CP-xxx.png`. |
| Interfaz (Edge) | **15 de 15** | Los primeros intentos fallaron por esperas fijas del script (la barra se actualiza ~1.7 s después del clic); con esperas por condición pasó completa. |

## Resultados por caso

| ID | Regla ERS | Resultado | Observación |
|---|---|---|---|
| CP-001 ★ | RF-VTA-12.1 | Pasó (interfaz) | La barra se pintó con los favoritos guardados en el servidor. No se cerró y reabrió el diálogo con favoritos previos. |
| CP-002 | RF-VTA-12.1 | Pasó (interfaz) | La barra respetó el orden de marcado, no el alfabético; la API devuelve el mismo orden. |
| CP-003 | RF-VTA-12.1 | Pasó (interfaz) | Mensaje de estado vacío exacto; también verificado con API y prueba unitaria. |
| CP-004 ★ | RF-VTA-12.2 | Pasó (interfaz) | La estrella agrega el producto a la barra. |
| CP-005 | RF-VTA-12.2 | Pasó (interfaz) | Desmarcar lo quita de la barra. |
| CP-006 | RF-VTA-12.2 | Pasó (interfaz) | La estrella de un favorito se ve marcada en el buscador. |
| CP-007 | RF-VTA-12.2 | Pasó (interfaz) | La estrella no elige el artículo ni cierra el panel. |
| CP-008 | RF-VTA-12.2 | Pasó (API) | Repetir un favorito existente da 204 sin duplicar. No se probó con una pestaña desactualizada. |
| CP-009 | RF-VTA-12.2 | Pasó (API) | Ids 0 y -1 dan 400. Falló en la primera pasada: ver BUG-001. |
| CP-010 | RF-VTA-12.2 | Pasó (API) | Id inexistente da 404. |
| CP-011 | RF-VTA-12.3 | Pasó (interfaz y API) | El quinto favorito (4 a 5) se agrega. |
| CP-012 ★ | RF-VTA-12.3 | Pasó (interfaz) | Toast con el texto exacto; no se agrega y siguen 5 favoritos. |
| CP-013 | RF-VTA-12.3 | Pasó (API) | 5 a 4 a 5; el nuevo queda al final. |
| CP-014 | RF-VTA-12.3 | Pasó (API) | 409 con la descripción exacta. |
| CP-015 | RF-VTA-12.3 | Pasó (API) | Concurrencia a nivel de API; no se usaron dos pestañas del navegador. |
| CP-016 ★ | RF-VTA-12.4 | Pasó (interfaz) | 27/11: se cerró sesión y se volvió a entrar; la barra mostró los mismos favoritos en el mismo orden. Script `ui-bd.mjs` y captura `mcp-CP-016-tras-reingreso.png`. |
| CP-017 | RF-VTA-12.4 | No ejecutado | Requiere otro equipo o navegador. |
| CP-018 | RF-VTA-12.4 | No ejecutado | Requiere otros usuarios (`cajero.demo1` y `cajero.demo2` no existen). |
| CP-019 | RF-VTA-12.4 | No ejecutado | No se cambió de sucursal. |
| CP-020 | RF-VTA-12.4 | No ejecutado | Cobertura parcial: la API devuelve `sinPrecio: true` y la prueba unitaria verifica botón deshabilitado, nota y clic sin efecto. Falta verlo en la interfaz en otra sucursal y comprobar que cuenta para el límite. |
| CP-021 | RF-VTA-12.5 | Pasó (interfaz) | El clic agrega una línea con cantidad 1. |
| CP-022 ★ | RF-VTA-12.5 | Pasó (interfaz) | Clics repetidos suben la cantidad en la misma línea (1 a 2 a 3). No se partió de una línea agregada con el buscador. |
| CP-023 | RF-VTA-12.5 | Pasó (interfaz) | Tres clics dejan una sola línea con cantidad 3. |
| CP-024 | RF-VTA-12.5 | Pasó (unitaria) | La línea desde el favorito es igual a la del buscador, con descuento de lista. No se probó con un artículo con descuento en el navegador. |
| CP-025 | RF-VTA-12.5 | Pasó (unitaria) | 25 clics dan cantidad 25, sin tope propio. |
| CP-026 | RF-VTA-12.5 | Pasó (unitaria) | Cantidad 2.5 pasa a 3.5. |
| CP-027 | RF-VTA-12.5 | Pasó (interfaz) | Reutiliza la fila vacía. |
| CP-028 ★ | RF-VTA-12.6 | Pasó (interfaz) | 27/11: con el artículo desactivado de verdad (`UPDATE dbo.Articulo SET Estado='I'`), la barra no lo muestra. Se restauró a `'A'`; verificado el 29/12 en solo lectura. |
| CP-029 | RF-VTA-12.6 | Pasó (API) | 27/11: con 1 favorito tras desactivar P9, se agregaron 4 más (204 en todos) hasta 5, sin mensaje de máximo. |
| CP-030 | RF-VTA-12.6 | Pasó (interfaz) | 27/11: tras reactivar el artículo, no reaparece en la barra y se puede volver a marcar (204). |
| CP-031 | RF-VTA-12.6 | Pasó (API) | Agregar un artículo inactivo da 404. |
| CP-032 ★ | RF-VTA-12.7 | Pasó (interfaz) | 27/11: Nuevo Pedido no muestra la barra ni la estrella en el buscador. Capturas `cp032-pedidos.png` y `mcp-CP-032-pedidos-sin-barra.png`. |
| CP-033 | RF-VTA-12.7 | Pasó (interfaz) | 27/11: Restaurantes (pantalla de entrada) no muestra la barra. |
| CP-034 | RF-VTA-12.7 | Pasó (interfaz) | 27/11: Punto de Venta (pantalla de entrada) no muestra la barra. |
| CP-035 | RF-VTA-12.7 | Pasó (unitaria) | En modo edición no se muestra la barra ni se piden los favoritos. No se probó en el navegador. |
| CP-036 | RF-VTA-12.8 | No ejecutado | Requiere un usuario con solo `CrearBoleta`. |
| CP-037 ★ | RF-VTA-12.8 | **Falló** | 27/11, con `soportedc` (tiene `CrearFactura`, no `PuntoDeVenta`): la barra aparece, pero el buscador responde 403 y no hay estrellas. No puede marcar favoritos; contradice CA-8. **Bug 13978.** Capturas `mcp-CP-037-barra-visible-crearfactura.png` y `mcp-CP-037-buscador-sin-resultados.png`. |
| CP-038 | RF-VTA-12.8 | No ejecutado | Requiere un usuario sin permisos. El 401 sin token que se probó no es el caso (se espera 403). |
| CP-039 | RF-VTA-12.8 | No ejecutado | No se revisó el catálogo de permisos. |

★ = caso de la suite de demo (13977).

### Cobertura por regla

| Regla | Pasaron | No ejecutados / fallados |
|---|---|---|
| RF-VTA-12.1 | 3 de 3 | — |
| RF-VTA-12.2 | 7 de 7 | — |
| RF-VTA-12.3 | 5 de 5 | — |
| RF-VTA-12.4 | 1 de 5 | 4 |
| RF-VTA-12.5 | 7 de 7 | — |
| RF-VTA-12.6 | 4 de 4 | — |
| RF-VTA-12.7 | 4 de 4 | — |
| RF-VTA-12.8 | 0 de 4 | 3 no ejecutados y 1 fallado (CP-037) |

Las reglas 12.1, 12.2, 12.3, 12.5, 12.6 y 12.7 quedan completas. La 12.4 tiene 1 de 5 (faltan otros usuarios, otro equipo y otra sucursal) y la 12.8 no tiene ningún caso que pase: CP-037 falló y faltan 3.

## Defectos

### BUG-001 — Ids de producto inválidos devuelven 404 en vez de 400 (CERRADO)
- **Casos y regla:** CP-009, RF-VTA-12.2.
- **Pasos para reproducir:** con sesión iniciada, `POST /api/v1/ventas/favoritos` con `{ "idArticulo": 0 }` (y con `-1`).
- **Esperado:** `400` por validación.
- **Obtenido:** `404` con "El producto no existe o no está activo."
- **Causa:** los comandos eran `ICommand` sin respuesta y el decorador de validación para ese tipo está comentado en `Application/DependencyInjection.cs`, así que el validador no corría.
- **Severidad:** Baja. La interfaz nunca envía esos ids y no hay efecto sobre datos; solo el contrato de la API y un mensaje engañoso.
- **Estado:** corregido antes del commit `f5e1fe6` (comandos pasan a `ICommand<bool>`) y verificado: CP-009 pasa.
- **Evidencia:** primera pasada de la API 24 de 26, segunda 26 de 26.

### Bug 13978 — El buscador exige PuntoDeVenta y bloquea favoritos a usuarios solo CrearFactura/CrearBoleta (ABIERTO)
- **Casos y regla:** CP-037, RF-VTA-12.8 (CA-8). Work item: Bug 13978 (vinculado al Test Case 13974).
- **Pasos para reproducir:** con un usuario con `CrearFactura` y sin `PuntoDeVenta` (`soportedc`), abrir Ventas → Nueva Venta y escribir en el buscador de artículos.
- **Esperado:** puede buscar y marcar o desmarcar favoritos sin ningún permiso adicional.
- **Obtenido:** la barra de favoritos aparece, pero `GET api/v1/articulos-venta` responde 403 y no hay resultados ni estrellas.
- **Causa:** el buscador exige `PuntoDeVenta` (`ArticuloVentaController.cs:47-48`); la restricción es anterior a RF-VTA-12. Los endpoints de favoritos sí aceptan `CrearFactura` o `CrearBoleta`.
- **Severidad:** Media (Severity 3 en Azure DevOps).
- **Estado:** abierto, **reproducido el 27/11/2026** con un usuario real en la BD de desarrollo. Opciones: permitir el buscador con `CrearFactura`/`CrearBoleta` o ajustar CA-8 con Andrea.
- **Evidencia:** capturas `mcp-CP-037-*.png` y comentario en el Bug 13978.

## Observaciones (no son defectos de los casos)

| # | Observación | Severidad | Estado |
|---|---|---|---|
| OBS-1 | Tras marcar una estrella, la barra se actualiza en ~1.7 s (alta ~0.7 s y recarga ~1 s) por la lectura de precios del servidor. | Baja | Abierta |
| OBS-2 | El buscador de artículos exige `PuntoDeVenta`. Verificado el 27/11 para `CrearFactura` (ver Bug 13978); falta verificar `CrearBoleta` (CP-036). | Media | Convertida en el Bug 13978 |
| OBS-3 | El script 32 no está ejecutado en certificación. Sin él, QA no puede ejecutar la suite allí. | Alta para QA | Abierta |
| OBS-4 | El decorador de validación y logging para `ICommand` sin respuesta está comentado en todo el proyecto; otros comandos así no se validan. Fuera del alcance de RF-VTA-12. | Media | Abierta, a revisar por el equipo |
| OBS-5 | Las capturas de `recursos/evidencias/capturas` muestran datos reales (nombre de una persona, empresa y artículos). No adjuntarlas a work items ni compartirlas fuera del equipo sin ocultarlos. | Media | Abierta |
| OBS-6 | La brecha conocida de reactivación (producto desactivado y reactivado sin que el usuario abra Nueva Venta entre medias) sigue sin cubrirse. | Baja | Aceptada en el diseño |

## Conclusión

**Recomendación: no aprobar el pase a producción hasta corregir el Bug 13978.**
- Hay un defecto abierto y reproducido: el Bug 13978 (CP-037). Un usuario con solo `CrearFactura` no puede usar favoritos aunque la barra aparezca; contradice CA-8.
- Lo demás va bien: 31 de 32 casos ejecutados pasaron (96.9 %), y la suite de demo está 7 de 8 Passed y 1 Failed. Las reglas 12.1, 12.2, 12.3, 12.5, 12.6 y 12.7 están completas, incluida la concurrencia del máximo de 5.
- Reservas: faltan **7 de 39 casos** (CP-017, 018, 019, 020, 036, 038, 039): otro equipo, otros usuarios, otra sucursal y el catálogo de permisos. La regla 12.8 no tiene ningún caso que pase.
- Antes de pasar a producción: corregir el Bug 13978 y repetir CP-037; ejecutar el script 32 en la BD de cada empresa; crear usuarios de prueba (`CrearBoleta` solo, sin permisos y un segundo cajero) para los casos pendientes.
- Límites de la evidencia: CP-028 y CP-029/030 modificaron un artículo de la BD de desarrollo (restaurado). CP-022 pasa con la reserva ya anotada en su fila.

Los datos usados son los del tenant de desarrollo; las evidencias no contienen credenciales.
