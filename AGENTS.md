# AGENTS.md — Reglas comunes del equipo (Hackathon IA)

Aplican a cualquier asistente de IA que trabaje en este workspace.

## Reglas obligatorias

1. **Solo datos ficticios.** Nunca uses datos reales de clientes, RUC, correos, credenciales ni documentos de producción. Si el material de entrada parece real, avisa y reemplázalo por datos inventados.
2. **Solo repos `Hackathon-*`** (`Hackathon-Back-PV`, `Hackathon-Front-PV`). No leas ni modifiques otros repos en Azure DevOps ni en disco.
3. **Work items:** todo título empieza con `[DEMO]` y lleva la etiqueta `hackathon-ia`.
4. **Borrador primero.** Antes de crear o modificar algo en Azure DevOps (work items, ramas, PR, comentarios, casos de prueba), muestra el borrador completo y espera confirmación explícita.
5. **No guardes secretos** (contraseñas, cadenas de conexión, tokens) en archivos del repo ni en la documentación.
6. Entregables en `recursos/` con nombre numerado: `NN-<tipo>-<slug>.md` (NN = siguiente número libre, dos dígitos).

## Cadena de trabajo (skills en `.claude/skills/`)

acta → `historia-de-usuario` → `requisito-ers` → `diseno-tecnico` → `casos-de-prueba` → `reporte-qa` → `matriz-trazabilidad`

## Backend — `Hackathon-Back-PV` (.NET, Clean Architecture + CQRS sin MediatR)

- Proyectos: `API → Application → Domain ← Infrastructure`.
  - API: controllers, middleware, `Program.cs`.
  - Application: commands, queries, handlers, validators.
  - Domain: entidades, errores, `Result`.
  - Infrastructure: EF Core, repositorios, SUNAT, JWT.
- **CQRS propio:** una carpeta por operación en `Application/Features/{Feature}/Commands|Queries/{Operacion}/` con `…Command.cs` (sealed record `ICommand<T>`), `…CommandHandler.cs` y `…CommandValidator.cs`. Los controllers inyectan `ICommandHandler<,>` / `IQueryHandler<,>` directamente.
- **Result Pattern:** los handlers devuelven `Result`/`Result<T>`; nunca excepciones por fallos de negocio. Errores como fábricas estáticas en `{Aggregate}Errors` (`NotFound`, `Conflict`, `Problem`…).
- **Decoradores** `LoggingDecorator` y `ValidationDecorator` sobre todos los handlers (Scrutor `.Decorate()`).
- **Scrutor:** handlers y clases `*Repository` se registran por convención (scoped); no registrar uno a uno.
- **Entidades DDD:** heredan `Entity`, constructor privado, `Create()` estático que devuelve `Result<T>`, colecciones privadas expuestas como `IReadOnlyCollection<T>`.
- **Repositorios:** interfaz `I{Aggregate}Repository` en Domain, implementación en Infrastructure; persistencia con `IUnitOfWork`.
- **Datos:** database-first, SIN migraciones EF. Cambios de esquema en `scripts/*.sql` (idempotentes). Mapeo en `Infrastructure/Configurations/` con `IEntityTypeConfiguration<T>`. Ojo con tablas legacy (triggers → `UseSqlOutputClause(false)`, columnas shadow, IDs calculados con `MaxAsync()`).
- **SQL de lectura/analítica:** predicados sargables sobre fechas (rango, sin `CAST` sobre la columna), `WITH (NOLOCK)` y timeout de 120 s.
- **Fechas:** hora de Lima vía `IDateTimeService`; nunca `DateTime.Now`.
- **Auth:** controllers con `[Authorize]`; permisos en cada acción con `IPermisoPosService.TienePermisoAsync(EPoliticaPOS.X, ct)` (enum 8000–8999). Sin claims de permisos en el JWT. Multi-tenant por `sufijo`.
- **Feature nueva:** Domain (entidad + Errors + interfaz de repo) → Application (command/query + handler + validator) → Infrastructure (configuración EF + repo + script SQL) → API (controller con ruta versionada `api/v{version}/{feature}`).
- Comandos: `dotnet build src/DataConsulting.PuntoVentaComercial.API/...csproj`, `dotnet run --project src/DataConsulting.PuntoVentaComercial.API`. No hay proyectos de test.

## Frontend — `Hackathon-Front-PV` (Angular 21)

- Stack: Angular 21 (todo standalone, sin NgModules), Angular Material, Bootstrap 5 (solo CSS), TypeScript, RxJS, Vitest. DI solo con `inject()`.
- Estructura `src/app/`: `core/` (services, models, guards, interceptors), `layout/shell/`, `pages/{feature}/` (`{feature}-list/` + diálogos `{feature}-*-dialog/`), `shared/`.
- **Estado local:** Signals para componentes, `Observable` para HTTP. Sin NgRx.
- **HTTP:** el `apiInterceptor` antepone la URL base y el JWT; los servicios usan rutas relativas `/api/v1/...`.
- **Errores:** el interceptor es el ÚNICO que muestra toasts de error HTTP. Los componentes no llaman `toast.error` en `error:`; solo reinician su estado. `toast.success` sí está permitido.
- **Permisos:** se cargan una vez por sesión desde `GET /api/v1/auth/permisos` (`PermisosService`). Rutas con `authGuard` + `permisoGuard(...)`; botones con `*appPermiso`. `PuntoVentaPermisoEnum` debe mantenerse en sincronía con `EPoliticaPOS` del backend.
- **Formularios:** en modo edición, usar `form.getRawValue()` (no `form.value`). No usar ternarios entre Observables de tipos distintos (TS2349): usar if/else.
- **Diálogos:** `MatDialog` con `panelClass: 'scop-dialog'`, `disableClose: true`.
- **Tema:** variables CSS (`--bg-card`, `--text-body`, …); nada de `#fff`/`#000` fijos; modo oscuro con `html.dark`.
- **Sin polling ciego:** ningún `setInterval` que llame a un endpoint sin condición.
- **Fechas de negocio:** usar `core/utils/fecha-local.ts`, nunca `toISOString()`.
- **Feature nueva:** model → service → list page → diálogos → ruta con guards → enlace en sidebar → `*appPermiso` en botones → enum de permiso en ambos lados.
- Comandos: `npm start`, `npm run build`, `npm test`.

## Documentación de referencia

- `Hackathon-Back-PV/CLAUDE.md`, `Hackathon-Back-PV/Patrones.md`, `Hackathon-Front-PV/CLAUDE.md` — detalle completo. Consúltalos antes de proponer diseño o código.
