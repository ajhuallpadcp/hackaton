# Verificación del Backend por revisión de código — RF-VTA-12 "Favoritos en Nueva Venta"

- **Repositorio:** Hackathon-Back-PV, rama `certificacion` (HEAD `e86a70a`, PR 11316). Contiene el commit `f5e1fe6` (#13964 #13965, PR 11314).
- **Compilación:** `dotnet build PuntoVentaComercial.slnx` → **0 errores**, 38 advertencias. Ninguna advertencia es de archivos de favoritos.
- **Alcance:** revisión estática. Esta noche no hay VPN, así que no se ejecutó contra la BD.
- **Rutas:** `API/…` = `src/DataConsulting.PuntoVentaComercial.API/`, `App/…` = `…Application/`, `Dom/…` = `…Domain/`, `Inf/…` = `…Infrastructure/`.

## Tabla de verificación

| Regla ERS | Caso | Qué exige | Dónde se implementa (archivo:línea) | ¿Cumple? |
|---|---|---|---|---|
| RF-VTA-12.1 | CP-001 | Barra de favoritos en Nueva Venta, en orden de alta | `API/Controllers/Favoritos/ArticuloFavoritoController.cs:27-35` (GET `api/v1/ventas/favoritos`)<br>`App/Features/Favoritos/Queries/GetFavoritosArticulos/GetFavoritosArticulosQueryHandler.cs:26,53-57`<br>`Inf/Repositories/ArticuloFavoritoRepository.cs:9-15` (`orderby f.Id` = orden de alta, IDENTITY) | **Sí** |
| RF-VTA-12.2 | CP-004 | Marcar y desmarcar con la estrella | POST: `ArticuloFavoritoController.cs:37-45` → `AgregarFavoritoArticuloCommandHandler.cs:14-34`<br>DELETE: `ArticuloFavoritoController.cs:47-55` → `QuitarFavoritoArticuloCommandHandler.cs:13-18` → `ArticuloFavoritoRepository.cs:44-48`<br>Alta idempotente: `ArticuloFavoritoRepository.cs:36-41` | **Sí** |
| RF-VTA-12.3 | CP-012 | Máximo 5; al intentar el 6.º, 409 con "Máximo 5 favoritos. Quita uno para agregar otro." | `Dom/Favoritos/FavoritoReglas.cs:7` (`MaxFavoritos = 5`)<br>`Dom/Favoritos/ArticuloFavoritoErrors.cs:8-10` (Conflict con el texto exacto)<br>`AgregarFavoritoArticuloCommandHandler.cs:28-33`<br>`ArticuloFavoritoRepository.cs:28-34`: INSERT condicional en una sola sentencia con `UPDLOCK, HOLDLOCK`, así dos pestañas no superan el máximo<br>`API/Extensions/ResultExtensions.cs:26`: Conflict → 409 | **Sí** |
| RF-VTA-12.4 | CP-016 | Por usuario, persistentes y comunes a todas las sucursales | Tabla `dbo.UsuarioArticuloFavorito`: `scripts/2. BD Cliente/32. UsuarioArticuloFavorito.sql:16-23`, sin columna de sucursal y con `UNIQUE (PrincipalId, IdArticulo)`<br>Usuario tomado siempre del JWT (`sub`): `Inf/Services/CurrentUserService.cs:33-35`, usado en los 3 handlers<br>El cliente nunca envía el id de usuario: `QuitarFavoritoArticuloCommandHandler.cs:15-16`<br>Precio por sucursal sin perder el favorito (`SinPrecio`): `GetFavoritosArticulosQueryHandler.cs:30-35,53-57` | **Sí** (persistencia real en BD no ejecutada esta noche) |
| RF-VTA-12.5 | CP-022 | Clic agrega 1 o suma en la misma línea | Regla del Front, no del backend: `Hackathon-Front-PV/src/app/pages/ventas/ventas-form-dialog/ventas-form-dialog.ts:388-414` (`agregarDesdeFavorito`). El backend solo entrega `Articulo` con su precio (`GetFavoritosArticulosQueryHandler.cs:41-55`) | **Sí** (Front: Vitest CP-021…027 y prueba de interfaz) |
| RF-VTA-12.6 | CP-028 | Producto desactivado: se quita de favoritos y al reactivarse no vuelve | `Dom/Favoritos/IArticuloFavoritoRepository.cs:28-30` (contrato)<br>`ArticuloFavoritoRepository.cs:50-56` (`PurgarInactivosAsync`: **DELETE** de los favoritos cuyo artículo no tiene `Estado = 'A'`)<br>La purga corre al listar (`GetFavoritosArticulosQueryHandler.cs:23-24`) y antes de agregar (`AgregarFavoritoArticuloCommandHandler.cs:18-19`), así el espacio liberado no cuenta para el máximo<br>La lectura también filtra activos: `ArticuloFavoritoRepository.cs:12`<br>No se puede marcar un artículo inactivo: `AgregarFavoritoArticuloCommandHandler.cs:21-22` (404 `Favorito.ArticuloNoDisponible`) | **Sí, con una observación** (ver R-1) |
| RF-VTA-12.7 | CP-032 | Solo en Nueva Venta (no Pedidos, Restaurantes ni POS) | Endpoint bajo `api/v1/ventas/favoritos` (`ArticuloFavoritoController.cs:19`)<br>Front: el único consumidor de `ArticuloFavoritoService` y de `app-ventas-favoritos-bar` es `ventas-form-dialog` (búsqueda en todo `src/app`). Barra solo al crear, no al editar: `ventas-form-dialog.ts:351,359` | **Sí** |
| RF-VTA-12.8 | CP-037 | Sin permiso nuevo: basta CrearFactura o CrearBoleta | `ArticuloFavoritoController.cs:57-59` (`TieneAccesoNuevaVentaAsync` = `CrearFactura` **o** `CrearBoleta`), aplicado en GET, POST y DELETE (`:30, :40, :50`) → 403 sin ninguno<br>`Dom/Enums/EPoliticaPOS.cs` sin valores nuevos (búsqueda "Favorit": 0 coincidencias)<br>Front: botón "Nueva Venta" con `*appPermiso="[P.CrearFactura, P.CrearBoleta]"` (`ventas-list.html:9`) | **Sí** |

## Bug ya corregido: ids 0 y -1 devolvían 404 en vez de 400

| Punto | Evidencia en el código |
|---|---|
| POST con `idArticulo` 0 o negativo | `AgregarFavoritoArticuloCommandValidator.cs:9-11` (`GreaterThan(0)`) → ValidationError → 400 (`ResultExtensions.cs:23`). El validador corre antes del handler, que habría respondido 404 `ArticuloNoDisponible`. |
| DELETE `/favoritos/0` y `/favoritos/-1` | La ruta `{idArticulo:int}` acepta 0 y -1 (`ArticuloFavoritoController.cs:47`); `QuitarFavoritoArticuloCommandValidator.cs:9-11` responde 400. |
| Estado | Corregido e incluido en `f5e1fe6`, que ya está en `certificacion`. La re-prueba contra BD quedó en la PC anterior (26/11). |

## Observaciones y riesgos (no bloquean las reglas)

- **R-1 (RF-VTA-12.6, baja):** la purga es *perezosa*: borra el favorito recién cuando ese usuario abre Nueva Venta o agrega otro favorito. Si un producto se desactiva y se reactiva **antes** de que el cajero vuelva a abrir Nueva Venta, el favorito nunca llega a purgarse y sigue en la barra. Lo normal (desactivar y que el cajero abra Nueva Venta mientras sigue inactivo) sí cumple. Si el negocio exige el caso estricto, la purga debería ocurrir al desactivar el artículo. La desactivación la hace el ERP legacy, así que haría falta un trigger o un job. Hay que confirmarlo con Andrea en el ERS.
- **R-2 (rendimiento, baja/media):** el GET de favoritos ejecuta el SP completo `dbo.GetListaPreciobyCriterios` (todo el catálogo de la sucursal) para obtener el precio de 5 artículos como máximo (`GetFavoritosArticulosQueryHandler.cs:41-49`), cada vez que se abre Nueva Venta. Con catálogos grandes puede sumar latencia. Conviene medirlo en certificación.
- **R-3 (diseño, informativo):** el GET hace un DELETE (purga) dentro de una lectura. Es intencional y está documentado, pero hay que tenerlo en cuenta en auditorías o réplicas de solo lectura.
- **R-4 (informativo):** el script `32. UsuarioArticuloFavorito.sql` dice "ejecutar SOLO en la BD local de pruebas". Antes de un pase real hay que revisar ese encabezado y su inclusión en el consolidado.
- **Seguridad:** sin SQL dinámico concatenado (todo `ExecuteSqlInterpolatedAsync`, parametrizado). El usuario sale siempre del JWT y no del cliente, así que nadie puede leer ni modificar los favoritos de otro.
