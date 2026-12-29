# Borradores para Azure DevOps — esperan el OK de Alexander

Proyecto: DCP - Punto de Venta Comercial ERPSCOP · Test Plan 13975 · Suite 13977 · PBI 13963

---

## A. Comentario en cada Test Case (formato Markdown)

Encabezado común (se repite en los 8):

> **Resultado QA 27/11/2026: Passed** · Ambiente: Front `certificacion` (bf8e50c), Back `certificacion` (e86a70a). Sin VPN a la BD: interfaz probada con Playwright (Edge) y **API simulada** con datos ficticios equivalentes a la precondición del caso. Evidencia completa: `Guia_QA_RF-VTA-12.pdf`.

### 13967 · CP-001 (RF-VTA-12.1)
- **Interfaz (Playwright):** al abrir Nueva Venta, la barra muestra los 3 favoritos en orden de alta. Con un cajero sin favoritos se ve "Aún no tienes favoritos. Márcalos con la estrella desde el buscador." → OK.
- **Unitarias (Vitest):** CP-001/CP-002 y CP-003 en verde (565/565 en total).
- **Backend (revisión):** GET `api/v1/ventas/favoritos` ordena por orden de alta (`ArticuloFavoritoRepository.cs:9-15`).
- **Evidencia:** `CP-001.png`, `CP-001-barra-vacia.png`.

### 13968 · CP-004 (RF-VTA-12.2)
- **Interfaz:** la estrella del buscador agrega el producto a la barra (4 de 5), sin elegirlo y sin cerrar el buscador → OK.
- **Unitarias:** CP-004, CP-005 (desmarcar) y CP-007 en verde.
- **Backend:** POST y DELETE `api/v1/ventas/favoritos`, idempotentes.
- **Evidencia:** `CP-004.png`.

### 13969 · CP-012 (RF-VTA-12.3)
- **Interfaz:** con 5 favoritos, marcar el 6.º muestra "Máximo 5 favoritos. Quita uno para agregar otro."; la barra sigue con 5 y la estrella no cambia → OK.
- **Unitarias:** CP-012 en verde.
- **Backend:** `FavoritoReglas.MaxFavoritos = 5`, 409 con el texto exacto e INSERT atómico (concurrencia 2/2 el 26/11 con BD).
- **Evidencia:** `CP-012.png`.

### 13970 · CP-016 (RF-VTA-12.4)
- **Interfaz:** al cerrar sesión se borra la sesión del navegador; al volver a entrar aparecen los mismos favoritos en el mismo orden → OK (estado guardado en el **servidor simulado**).
- **Backend (revisión):** tabla `dbo.UsuarioArticuloFavorito` por `PrincipalId`, sin sucursal; el usuario sale siempre del JWT.
- **No ejecutado:** persistencia real en BD (sin VPN; tampoco se ejecutó el 26/11). Pendiente re-prueba en certificación.
- **Evidencia:** `CP-016.png`.

### 13971 · CP-022 (RF-VTA-12.5)
- **Interfaz:** dos clics en el favorito dejan una sola línea con cantidad 2 y total S/ 9.00 (mismo comportamiento que N → N+1 del caso) → OK.
- **Unitarias:** CP-021 a CP-027 en verde (incluye 3 clics = cantidad 3).
- **Evidencia:** `CP-022.png`.

### 13972 · CP-028 (RF-VTA-12.6)
- **Passed por decisión de QA con base en revisión de código:** `PurgarInactivosAsync` borra (no solo oculta) los favoritos de artículos inactivos al listar y antes de agregar (`ArticuloFavoritoRepository.cs:50-56`); no se puede marcar un artículo inactivo.
- **No ejecutado:** la desactivación real de un artículo requiere BD (tampoco se ejecutó el 26/11). Pendiente re-prueba en certificación.
- **Observación R-1:** si el artículo se desactiva y se reactiva antes de que el cajero vuelva a abrir Nueva Venta, el favorito no se llega a purgar.
- **Evidencia:** `verificacion-backend.md`.

### 13973 · CP-032 (RF-VTA-12.7)
- **Interfaz:** Nuevo Pedido se abre sin barra y sin ninguna llamada a `/ventas/favoritos` → OK.
- **Unitarias:** CP-035 (al editar una venta no aparece la barra) en verde.
- **Código:** el único consumidor de la barra y del servicio es `ventas-form-dialog`.
- **Evidencia:** `CP-032.png`.

### 13974 · CP-037 (RF-VTA-12.8)
- **Passed por decisión de QA con base en revisión de código:** GET/POST/DELETE de favoritos exigen `CrearFactura` **o** `CrearBoleta`; no se agregó permiso nuevo.
- **No ejecutado:** requiere usuarios con permisos reales en BD (tampoco se ejecutó el 26/11).
- **Riesgo confirmado en código:** el buscador de artículos (`GET api/v1/articulos-venta`) exige `PuntoDeVenta` (`ArticuloVentaController.cs:47-48`). Un usuario con solo `CrearFactura` y sin `PuntoDeVenta` no podría buscar ni marcar estrellas. La precondición del caso ya supone acceso a la búsqueda. Viene de antes de RF-VTA-12. Validar con Andrea si CA-8 lo admite.
- **Evidencia:** `verificacion-backend.md`.

---

## B. Comentario resumen en el PBI 13963

## Resumen QA 27/11/2026 · RF-VTA-12 Favoritos en Nueva Venta (actualiza el del 26/11)

**Recomendación: aprobar el pase a producción con reservas** (re-probar con BD en certificación antes del despliegue).

| Suite de demo 13977 | Resultado |
|---|---|
| CP-001, CP-004, CP-012, CP-022, CP-032 | **Passed**: ejecutados en interfaz (Playwright, API simulada) + unitarias |
| CP-016 | **Passed**: interfaz con servidor simulado + revisión de código |
| CP-028, CP-037 | **Passed por decisión de QA**: revisión de código; **no ejecutados con BD** |

**Hoy, 27/11, sin VPN:** `npm test` 565/565 (19/19 favoritos) · Playwright 7/7 verificaciones (24 s) · `dotnet build` 0 errores · revisión de las reglas 12.1 a 12.8 en el backend: todas implementadas.
**26/11, con BD:** API 26/26 · concurrencia 2/2 · interfaz 15/15 · BUG-001 (ids 0 y -1 → 404 en vez de 400) corregido y verificado.

**Reservas y riesgos**
- Re-probar con BD: CP-016 (persistencia), CP-028 (desactivar artículo) y CP-037 (permisos).
- El buscador exige `PuntoDeVenta`: un usuario con solo CrearFactura/CrearBoleta no puede marcar estrellas (anterior a RF-VTA-12; confirmar con Andrea, CA-8).
- R-1: purga perezosa de desactivados (un artículo desactivado y reactivado entre dos aperturas sigue como favorito).
- OBS-01 (fuera de alcance): sin el permiso "Modificar precio de venta" el subtotal de la venta sale en S/ 0.00.
- Ejecutar el script `32. UsuarioArticuloFavorito.sql` en la BD de cada empresa antes del despliegue.

**Entrega:** PR certificacion → produccion en Hackathon-Back-PV y Hackathon-Front-PV, vinculados a este PBI. Los aprueba **Soporte**.

---

## C. Pull Requests certificacion → produccion (NO se completan)

- **Repos:** Hackathon-Back-PV y Hackathon-Front-PV · origen `refs/heads/certificacion` → destino `refs/heads/produccion`.
- **Vínculo:** work item 13963 · sin autocompletar · sin aprobar.
- **Título Back:** `[DEMO] Pase a producción · RF-VTA-12 Favoritos en Nueva Venta (Backend y SQL)`
- **Título Front:** `[DEMO] Pase a producción · RF-VTA-12 Favoritos en Nueva Venta (Frontend)`

### Descripción (notas de versión) — Back

**Notas de versión · RF-VTA-12 Favoritos en Nueva Venta (ERS v1.8) · PBI 13963**

**Qué incluye** (3 commits: f5e1fe6, PR 11314, PR 11316; 18 archivos, +446)
- Tabla `dbo.UsuarioArticuloFavorito` (script `scripts/2. BD Cliente/32. UsuarioArticuloFavorito.sql`, incluido en el consolidado).
- Endpoints `GET/POST/DELETE api/v1/ventas/favoritos`: máximo 5 por usuario (409 "Máximo 5 favoritos. Quita uno para agregar otro."), alta atómica, purga de artículos desactivados, precio por sucursal.
- Sin permiso nuevo: basta `CrearFactura` o `CrearBoleta`.

**Antes de desplegar:** ejecutar el script 32 en la BD de cada empresa (es idempotente). Revisar su encabezado, que dice "solo BD local de pruebas".

**QA:** 8/8 casos de la suite 13977 en Passed. CP-016, CP-028 y CP-037 sin ejecución con BD: re-probar en certificación. Bug corregido: ids 0 y -1 → 400. Matriz de trazabilidad y reporte: `Guia_QA_RF-VTA-12.pdf`.

**Aprobación:** QA aprobó el release a certificación. **El release a producción lo aprueba Soporte.**

### Descripción (notas de versión) — Front

**Notas de versión · RF-VTA-12 Favoritos en Nueva Venta (ERS v1.8) · PBI 13963**

**Qué incluye** (3 commits: f79a9f7, PR 11315, PR 11317; 9 archivos, +559 −2)
- Barra "Mis favoritos" en Nueva Venta (solo al crear, no al editar), en orden de alta, con estado vacío.
- Estrella en el buscador para marcar o desmarcar sin elegir el artículo ni cerrar el panel.
- Un clic agrega 1 o suma en la misma línea, con las mismas reglas del buscador.
- 19 pruebas Vitest nuevas (`ventas-favoritos.spec.ts`); `npm test` 565/565.

**Depende de:** el PR del Backend (endpoints `api/v1/ventas/favoritos`) y del script 32 en BD.

**QA:** Playwright 7/7 verificaciones en la pantalla real (API simulada, sin VPN). 8/8 casos en Passed; CP-016, CP-028 y CP-037 pendientes de re-prueba con BD.

**Aprobación:** QA aprobó el release a certificación. **El release a producción lo aprueba Soporte.**
