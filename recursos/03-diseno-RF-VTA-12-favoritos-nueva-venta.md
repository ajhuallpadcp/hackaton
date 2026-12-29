# Diseño técnico — RF-VTA-12 Productos favoritos en Nueva Venta

Origen: `recursos/02-ers-RF-VTA-12-favoritos-nueva-venta.md` (ERS v1.1) e historia `recursos/01-historia-favoritos-nueva-venta.md` v1.2.
Alcance de este documento: solo propuesta. No se escribió ni se modificó código ni scripts. Datos de ejemplo ficticios.

Abreviaturas de rutas: `{Back}` = `Hackathon-Back-PV/src/DataConsulting.PuntoVentaComercial`, `{Front}` = `Hackathon-Front-PV/src/app`.

## 1. Resumen

Los favoritos se guardan en una tabla nueva por usuario (`PrincipalId`) dentro de la BD de cada empresa. Se exponen con tres endpoints bajo `api/v1/ventas/favoritos` (listar, agregar, quitar). En el front, una barra nueva dentro de `VentasFormDialog` muestra los favoritos y reutiliza `selectArticulo`/`onLineChange` para agregar a la venta; el buscador de artículos del diálogo gana una estrella por opción.

No hay permiso nuevo, ruta nueva ni enlace de sidebar. No hay cambios en tablas legacy.

## 2. Hallazgos en el código existente

Referencias que el diseño reutiliza o respeta:

| Hallazgo | Dónde | Cómo se usa |
|---|---|---|
| Precedente de dato por usuario: tabla `UsuarioDashboardPreferencia (PrincipalId, WidgetCodigo, Preferencia, FechaModif, UNIQUE)` con SP de lectura/upsert | `Hackathon-Back-PV/scripts/2. BD Cliente/5. DashboardMejoras.sql`; `{Back}.Infrastructure/Repositories/DashboardRepository.cs` (líneas 202-230); handlers en `{Back}.Application/Features/Dashboard/Commands/SavePreferencia` | Se sigue la convención de clave por `PrincipalId`, script idempotente y sin FK a tablas legacy. No se reutiliza esa tabla (ver alternativas). |
| La clave del usuario es `ICurrentUserService.PrincipalId` | `{Back}.Application/Abstractions/Services/ICurrentUserService.cs` | Identifica al dueño de los favoritos. |
| El buscador de ventas usa el SP legacy `dbo.GetListaPreciobyCriterios`, que resuelve precio por sucursal, y deduplica por artículo | `{Back}.Infrastructure/Repositories/ArticuloVentaRepository.cs` (`SearchArticulosAsync`, `GetAllArticulosOfflineAsync`) | Fuente única de precio para las tarjetas de favoritos. |
| `ArticuloVentaController` exige `EPoliticaPOS.PuntoDeVenta` para buscar | `{Back}.API/Controllers/ArticuloVenta/ArticuloVentaController.cs` (líneas 31 y 47) | Ver riesgo R-1: afecta quién puede marcar con la estrella. |
| Estado de artículo: `Articulo.Estado` char(1); `"A"` = activo | `{Back}.Domain/Articulos/Articulo.cs`; `ArticuloRepository.cs` (línea 13, `a.Estado == "A"`) | Define "desactivado" para RF-VTA-12.6. |
| "Nueva Venta" es un diálogo, `VentasFormDialog`, abierto por `nuevo()` con `*appPermiso="[P.CrearFactura, P.CrearBoleta]"`; el mismo diálogo se abre para editar | `{Front}/pages/ventas/ventas-list/ventas-list.html` (línea 9), `ventas-list.ts` (líneas 204 y 221) | Define quién tiene "acceso a Nueva Venta" y dónde va la barra. |
| El buscador de artículos es un `mat-autocomplete` por fila (`articuloOptsPerRow`), con `selectArticulo(item, i)` y `onLineChange(i)`; `agregarDetalle()` crea filas y NO deduplica | `{Front}/pages/ventas/ventas-form-dialog/ventas-form-dialog.ts` (líneas 817-879, 934-941) y `.html` (líneas 379-470) | Punto de integración de estrella y clic en favorito. |
| El buscador pasa por `CatalogoCacheService.buscarArticulos` (online → API, offline → IndexedDB) | `{Front}/core/services/catalogo-cache.service.ts` (líneas 85-101) | Los favoritos requieren conexión (ver R-9). |
| El interceptor es el único que muestra toasts de error HTTP; `DashboardService` usa un contexto silencioso para llamadas que no deben avisar | `{Front}/core/services/dashboard.service.ts` (`silentCtx`); AGENTS.md | El mensaje del límite lo muestra el interceptor con el texto del backend. |
| Documentación desactualizada: `CLAUDE.md` dice `PuntoDeVenta=8002`/`Ventas=8003`; el enum real tiene `PuntoDeVenta=8008`/`Ventas=8009` | `{Back}.Domain/Enums/EPoliticaPOS.cs` (líneas 21-22); `{Front}/core/models/permiso.model.ts` | Solo informativo; el diseño usa los nombres del enum, no los números. |
| `CLAUDE.md` dice que no hay proyectos de test, pero existe `tests/Manuales.Verification/Program.cs` (verificador de consola) | `Hackathon-Back-PV/tests` | No hay marco de pruebas automáticas en el back para extender. |

## 3. Modelo de datos

Script nuevo (solo descripción): `Hackathon-Back-PV/scripts/2. BD Cliente/32. UsuarioArticuloFavorito.sql`. El número 32 sigue al último existente (`31. VentaEnlacePublico.sql`). Debe agregarse también a los consolidados `scripts/2. BD Cliente/00. CONSOLIDADO - BD Cliente.sql` y `scripts/BD PRODUCCION/00. CONSOLIDADO - BD Cliente.sql`, como el resto de scripts. Se ejecuta en la BD de cada empresa (tenant). Debe ser idempotente.

Tabla `dbo.UsuarioArticuloFavorito`:

| Columna | Tipo | Notas |
|---|---|---|
| `Id` | INT IDENTITY, PK | El orden de inserción define el orden de la barra (RF-VTA-12.1). |
| `PrincipalId` | INT NOT NULL | Usuario dueño. Sin FK a `Security.Principal`, igual que `UsuarioDashboardPreferencia`. |
| `IdArticulo` | INT NOT NULL | Sin FK a `dbo.Articulo` (tabla legacy), igual que `VentaEnlacePublico` con `dbo.Venta`. |
| `FechaAlta` | DATETIME NOT NULL | Hora de Lima enviada por la aplicación (`IDateTimeService`), no `GETDATE()` del servidor. |

Restricciones e índices:
- `UNIQUE (PrincipalId, IdArticulo)`: evita duplicados y sirve para buscar por usuario (columna líder `PrincipalId`).
- El límite de 5 no se puede expresar como restricción; se garantiza en el repositorio (sección 4).
- Sin sucursal en la tabla: los favoritos son por usuario y comunes a todas las sucursales (RF-VTA-12.4).

Impacto en tablas legacy: ninguno. No se tocan `dbo.Articulo`, `dbo.Venta` ni sus triggers.

## 4. Backend

Sigue Clean Architecture y vertical slices (Patrones.md §1, §13, §7, §8).

### Domain — `{Back}.Domain/ArticuloFavorito/` (carpeta nueva)

- `ArticuloFavorito` : `Entity`. Constructor privado, `Create(principalId, idArticulo, fechaAlta)` que devuelve `Result<ArticuloFavorito>`.
- `FavoritoReglas`: constante `MaxFavoritos = 5`. Es una constante de código, no va en appsettings (criterio de `RefreshTokenPolicy`).
- `ArticuloFavoritoErrors` (fábricas estáticas):
  - `LimiteAlcanzado` — `Error.Conflict`, descripción exacta: "Máximo 5 favoritos. Quita uno para agregar otro." (RF-VTA-12.3).
  - `ArticuloNoDisponible` — `Error.NotFound` (artículo inexistente o inactivo).
- `IArticuloFavoritoRepository` (interfaz en Domain, implementación en Infrastructure):
  - `GetIdsActivosAsync(principalId, ct)`: ids en orden de alta, solo de artículos activos.
  - `TryAddAsync(favorito, max, ct)`: inserta solo si el usuario tiene menos de `max` (resultado: agregado / ya existía / límite).
  - `RemoveAsync(principalId, idArticulo, ct)`.
  - `PurgarInactivosAsync(principalId, ct)`: borra los favoritos cuyo artículo no está `Estado='A'`.

### Application — `{Back}.Application/Features/ArticuloFavorito/` (carpeta nueva)

Una carpeta por operación con command/query, handler y validator (AGENTS.md):

| Operación | Tipo | Contenido |
|---|---|---|
| `Queries/GetFavoritosArticulos` | `IQuery<IReadOnlyList<ArticuloVentaItem>>` (parámetro opcional `IdSucursal`) | 1) `PurgarInactivosAsync`; 2) lee ids; 3) resuelve precio/stock/unidad reutilizando `IArticuloVentaRepository` con el mismo criterio de sucursal que `SearchArticulosVentaQueryHandler` (`VerTodasSucursales` + `IdSucursal`); 4) devuelve en orden de alta. Si no hay favoritos devuelve lista vacía sin llamar al SP. |
| `Commands/AgregarFavoritoArticulo` | `ICommand` con `IdArticulo` | Valida `IdArticulo > 0`; verifica que el artículo exista y esté activo (si no, `ArticuloNoDisponible`); `Create()`; `TryAddAsync`; si el repositorio informa límite, devuelve `LimiteAlcanzado`. Si ya era favorito, éxito sin cambios. |
| `Commands/QuitarFavoritoArticulo` | `ICommand` con `IdArticulo` | Valida; `RemoveAsync`; idempotente. |

`PrincipalId` sale de `ICurrentUserService`, nunca del request (RF-VTA-12.4: un usuario no puede tocar favoritos ajenos). Los handlers se registran por Scrutor y reciben `ValidationDecorator` y `LoggingDecorator` automáticamente; no se registra nada a mano.

### Infrastructure

- `{Back}.Infrastructure/Configurations/ArticuloFavoritoConfiguration.cs` (`IEntityTypeConfiguration<ArticuloFavorito>`): tabla `UsuarioArticuloFavorito`, índice único `(PrincipalId, IdArticulo)`. Registrar el `DbSet` en `ApplicationDbContext`.
- `{Back}.Infrastructure/Repositories/ArticuloFavoritoRepository.cs`: clase que termina en `Repository`, se registra sola por Scrutor.
  - `TryAddAsync` ejecuta un solo `INSERT … SELECT … WHERE (conteo del usuario bajo UPDLOCK/HOLDLOCK) < @max` y mira las filas afectadas. Así dos pestañas o dos terminales no pueden superar 5 (patrón comparable al `UPDLOCK, HOLDLOCK` de `RefreshTokenRepository.RotateAsync`).
  - `GetIdsActivosAsync` y `PurgarInactivosAsync` hacen JOIN con `dbo.Articulo` y filtran `Estado = 'A'`.
  - Fechas: recibe `fechaAlta` desde el handler vía `IDateTimeService` (Lima), no usa `DateTime.Now`.

### API — `{Back}.API/Controllers/ArticuloFavorito/ArticuloFavoritoController.cs` (nuevo)

Ruta base `api/v{version:apiVersion}/ventas/favoritos`, `[ApiController]`, `[ApiVersion(1)]`, `[Authorize]`, con handlers inyectados por constructor (sin dispatcher).

| Método | Ruta | Request | Respuesta | Errores |
|---|---|---|---|---|
| `GET` | `ventas/favoritos?idSucursal=` | — | `200` con la lista de `ArticuloVentaItem` en orden de alta (misma forma que el buscador) | `403` sin permiso |
| `POST` | `ventas/favoritos` | `{ "idArticulo": 101 }` | `204`; idempotente si ya era favorito | `409` `LimiteAlcanzado`; `404` `ArticuloNoDisponible`; `400` validación; `403` |
| `DELETE` | `ventas/favoritos/{idArticulo:int}` | — | `204`; idempotente | `400` validación; `403` |

Autorización (en cada acción, `IPermisoPosService.TienePermisoAsync`): se permite si el usuario tiene `EPoliticaPOS.CrearFactura` o `EPoliticaPOS.CrearBoleta`, los mismos permisos que habilitan el botón "Nueva Venta". No se crea permiso nuevo (RF-VTA-12.8). El mapeo `Error.Type` → HTTP se hace en el controlador, como en `ManualesController`.

## 5. Frontend

Sigue la checklist de feature nueva de AGENTS.md; los pasos de ruta, sidebar y enum de permiso no aplican porque no hay ruta, enlace ni permiso nuevos.

- **Modelo:** se reutiliza `PdvArticuloItem` (`{Front}/core/models/punto-de-venta.model.ts`). No hay modelo nuevo.
- **Servicio:** `{Front}/core/services/articulo-favorito.service.ts`, `@Injectable({ providedIn: 'root' })`, base `/api/v1/ventas/favoritos`. Métodos `listar(idSucursal)`, `agregar(idArticulo)`, `quitar(idArticulo)`, todos `Observable`. `listar` usa contexto silencioso, como `DashboardService`, para no mostrar toast si falla (por ejemplo sin conexión). `agregar` y `quitar` no lo usan: el interceptor muestra el mensaje del backend, incluido "Máximo 5 favoritos. Quita uno para agregar otro."
- **Componente:** `{Front}/pages/ventas/ventas-favoritos-bar/` (standalone, `inject()`, Signals). Entrada: lista de favoritos y estado de carga. Salida: evento `seleccionar(item)`. Muestra los botones en el orden recibido y, si la lista está vacía, el texto "Aún no tienes favoritos. Márcalos con la estrella desde el buscador." (RF-VTA-12.1). Estilos con variables CSS (`var(--bg-card)`, etc.), sin colores fijos, con soporte `html.dark`.
- **`VentasFormDialog`** (`ventas-form-dialog.ts` / `.html`):
  - Estado: signal `favoritos` y un `Set` de ids para pintar la estrella. Se cargan al abrir el diálogo en modo creación (ver supuesto S-3), con `idSucursal: this.permisos.sucursalActual()`.
  - Barra: se inserta en la zona de ítems, junto al botón "Agregar ítem" (`.html` líneas 375-382), solo en modo creación.
  - Clic en favorito (`agregarDesdeFavorito(item)`):
    - Si ya hay una fila en `detallesArray` con ese `idArticulo`: suma 1 a `cantidad` de esa fila y llama a `onLineChange(i)` para recalcular importes y el descuento escalado por cantidad (como en `selectArticulo`). No crea fila nueva (RF-VTA-12.5).
    - Si no existe: usa una fila vacía o crea una con `agregarDetalle()` y llama a `selectArticulo(item, i)`, con `cantidad` 1. Al pasar por las mismas funciones, las validaciones son las del buscador y no se agrega ningún tope (RF-VTA-12.5).
  - Estrella en el buscador: en cada `mat-option` del autocomplete de artículos (`.html` líneas 448-462) se añade un botón-estrella con `aria-label` y `aria-pressed`. Debe detener la propagación del clic y del `mousedown` para que no seleccione la opción ni cierre el panel. Al marcar llama a `agregar`; al desmarcar, a `quitar`. El estado cambia solo cuando el servidor confirma (sin actualización optimista), para no mostrar una estrella marcada si el backend respondió con el límite. Tras cambiar, se recarga la lista de favoritos para refrescar la barra.
  - Errores: los componentes no llaman a `toast.error`; solo reinician su estado (`loading`, estrella). Regla AGENTS.md.
- **Permisos en pantalla:** no hay `*appPermiso` nuevo. La barra y la estrella viven dentro de un diálogo que solo se abre con `CrearFactura` o `CrearBoleta`.
- **Pruebas (Vitest):** `ventas-favoritos.spec.ts` junto a `ventas-articulo.spec.ts` (mismo estilo): suma de cantidad en la misma línea, clics repetidos, no mostrar la barra en edición, estado vacío, estrella sin propagar el clic. Esto es diseño de pruebas del front; los casos funcionales salen de la skill `casos-de-prueba`.

## 6. Trazabilidad regla → diseño

| Regla | Elementos del diseño |
|---|---|
| RF-VTA-12.1 Barra, orden y estado vacío | Componente `ventas-favoritos-bar`; orden por `Id` IDENTITY (`GetIdsActivosAsync`); texto de estado vacío en el componente; `GET ventas/favoritos`; favorito sin precio en la sucursal deshabilitado con la nota "Sin precio en esta sucursal" (decisión 2). |
| RF-VTA-12.2 Estrella marcar/desmarcar | Estrella en `mat-option` del autocomplete; `POST` y `DELETE ventas/favoritos`; commands `AgregarFavoritoArticulo` y `QuitarFavoritoArticulo`. |
| RF-VTA-12.3 Límite de 5 | `FavoritoReglas.MaxFavoritos`; `TryAddAsync` atómico; `ArticuloFavoritoErrors.LimiteAlcanzado` (409, texto exacto), mostrado por el interceptor. |
| RF-VTA-12.4 Por usuario, persistente, todas las sucursales | Tabla con `PrincipalId` sin columna de sucursal; `PrincipalId` tomado de `ICurrentUserService`; almacenamiento en BD (sobrevive a cerrar sesión). |
| RF-VTA-12.5 Agregar a la venta | `agregarDesdeFavorito` con búsqueda por `idArticulo` en `detallesArray`; reutiliza `selectArticulo`/`onLineChange`. |
| RF-VTA-12.6 Desactivados y reactivados | `PurgarInactivosAsync` (borrado real, no solo filtro) en cada lectura; filtro `Estado='A'`; el espacio queda libre porque la fila se elimina. Ver R-4. |
| RF-VTA-12.7 Alcance acotado | Barra solo dentro de `VentasFormDialog` en modo creación; no se toca Pedidos, Restaurantes ni Punto de Venta. |
| RF-VTA-12.8 Sin permiso nuevo | Controlador autorizado con `CrearFactura` o `CrearBoleta`; sin cambios en `EPoliticaPOS` ni en `PuntoVentaPermisoEnum`. Ver R-1. |

## 7. Riesgos, supuestos y alternativas

### Decisiones aprobadas (26/11/2026)
1. **Desactivados (R-4): purga al leer.** No se crea trigger sobre `dbo.Articulo`. Se acepta la brecha documentada en R-4 (producto desactivado y reactivado sin que el usuario lea sus favoritos entre ambos momentos).
2. **Favorito sin precio en la sucursal actual (R-3):** se muestra deshabilitado, sin poder agregarlo a la venta, con la nota exacta "Sin precio en esta sucursal". Sigue guardado y cuenta para el límite de 5. Es un texto de la interfaz (no un error del backend).
3. **Modo edición del diálogo (S-3):** la barra solo se muestra en modo creación.
4. **Marcar de nuevo un favorito existente:** `POST` idempotente, responde `204` sin cambios.
5. **[PENDIENTE DE CONFIRMAR con Andrea] Permiso del buscador (R-1, Bug 13978), 29/12/2026:** `GET api/v1/articulos-venta` acepta `PuntoDeVenta`, `CrearFactura` o `CrearBoleta`, porque Nueva Venta lo usa para marcar favoritos y CA-8 / RF-VTA-12.8 piden que no haga falta ningún permiso adicional. Implementa el ERS v1.1 tal como está (no requiere cambiarlo). `GET articulos-venta/offline` sigue exigiendo solo `PuntoDeVenta` (lo usa el POS, no Nueva Venta). Corregido en el PR 11712. Propuesta por QA (Alexander) y ya aplicada en el PR 11712; **pendiente de confirmar** con Andrea (requisitos/diseño).

Efecto en el diseño: el componente `ventas-favoritos-bar` (sección 5) debe pintar como deshabilitado el favorito que no tenga precio en la sucursal actual y mostrar la nota. Para que el front lo sepa, `GET ventas/favoritos` devuelve también los favoritos sin precio en la sucursal con una marca `sinPrecio: true` (en vez de omitirlos); el handler `GetFavoritosArticulos` los completa con los datos básicos del artículo (id y descripción) tomados de `dbo.Articulo`. Estos favoritos no se agregan a la venta al hacer clic. Impacto en pruebas: añadir un caso para este escenario (CA-4.c con precio ausente en una sucursal).

### Riesgos
- **R-1 Permiso del buscador.** El endpoint de búsqueda exige `PuntoDeVenta`, mientras que Nueva Venta se abre con `CrearFactura`/`CrearBoleta`. Un usuario con solo estos últimos podría no poder buscar y, por tanto, no podría marcar favoritos. **Actualización 29/12/2026:** se confirmó con un usuario real (CP-037 falló, Bug 13978) y se resolvió con la decisión 5 (pendiente de confirmar): el buscador acepta también `CrearFactura` o `CrearBoleta` (PR 11712).
- **R-2 El SP legacy podría devolver artículos inactivos.** El texto de `dbo.GetListaPreciobyCriterios` no está en el repo y no lo verifiqué. Por eso la inclusión de activos se filtra directamente contra `dbo.Articulo.Estado = 'A'` en el repositorio de favoritos.
- **R-3 Favorito sin precio en la sucursal.** Como los favoritos son comunes a todas las sucursales (RF-VTA-12.4) pero el precio y la lista dependen de la sucursal, un favorito puede no tener precio en la sucursal actual. Sigue guardado y contando para el límite, pero no puede agregarse a la venta. Resuelto con la decisión 2: se muestra deshabilitado con la nota "Sin precio en esta sucursal".
- **R-4 Brecha en la purga al leer.** Si un producto se desactiva y se reactiva sin que el usuario lea favoritos entre ambos momentos, la fila sobrevive y reaparece, contra RF-VTA-12.6 (regla de reactivación). Un trigger en `dbo.Articulo` la cerraría, pero toca una tabla legacy compartida con otro sistema.
- **R-5 Rendimiento de la lectura.** Resolver precios reutiliza el SP legacy, que devuelve el catálogo completo (como el endpoint offline). Con 5 favoritos como máximo conviene medir el costo en una BD grande; el plan B sería una consulta de precios por ids (como `GetPreciosVigentesAsync`), con el riesgo documentado en ese método de duplicar la lógica del SP.
- **R-6 Concurrencia del límite.** Mitigado con el insert condicional atómico. Dos pestañas abiertas pueden mostrar la barra desactualizada hasta recargar.
- **R-7 Favorito desactivado con el diálogo abierto.** La barra puede mostrar un producto que ya no está activo; las validaciones de la venta (las mismas del buscador) son la última barrera.
- **R-8 Clic de la estrella dentro de `mat-option`.** Si no se detiene la propagación, el clic selecciona el artículo y cierra el panel. Hay que cubrirlo con prueba.
- **R-9 Sin conexión.** Los favoritos requieren la API; el buscador sí funciona offline con IndexedDB. Sin conexión la barra no se muestra y la estrella no se ofrece, sin toast (lectura silenciosa).

### Supuestos
- **S-1** `Articulo.Estado = 'A'` significa activo (confirmado por `ArticuloRepository`; otros valores se tratan como inactivo).
- **S-2** `PrincipalId` es único por BD de empresa y suficiente para identificar al usuario (los refresh tokens y el dashboard lo usan igual).
- **S-3** "Nueva Venta" equivale al modo creación de `VentasFormDialog`; la edición de una venta existente (misma pantalla) no lleva barra.
- **S-4** Un usuario no elimina su `PrincipalId` (se deshabilita), por lo que no hay limpieza por borrado de usuario.

### Alternativas descartadas
- **Guardar en `localStorage`/IndexedDB:** no cumple RF-VTA-12.4 (persistencia por usuario entre equipos y sesiones).
- **Reutilizar `UsuarioDashboardPreferencia` con JSON:** mezcla un uso ajeno, no permite índice único ni límite atómico y no permite la purga por JOIN.
- **Agregar una columna a `Security.Principal`:** toca una tabla legacy y obligaría a manipular JSON.
- **Trigger en `dbo.Articulo` (como opción por defecto):** cierra R-4 pero modifica una tabla legacy con otro sistema escribiendo. Se deja como alternativa pendiente de decisión.
- **Control del límite solo en el front o con conteo previo en el handler:** insuficiente ante concurrencia.

**Aprobado:** tabla dedicada + insert condicional atómico + purga al leer (sin trigger), con las 4 decisiones de la sección 7.
