---
name: pruebas-playwright
description: Escribe y ejecuta pruebas de interfaz con Playwright (playwright-core + Edge instalado) sobre el Front Hackathon-Front-PV, con API simulada y datos ficticios, y deja un JSON de resultados y tarjetas de evidencia. Úsala cuando pidan probar una pantalla como lo haría un usuario o automatizar casos de la suite de demo.
---

# Pruebas de pantalla con Playwright

## Antes de empezar
- Front en `http://localhost:4200` (`npm start` en `Hackathon-Front-PV`). Si no responde, avisa; no lo asumas.
- Edge instalado (`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`). Se usa `playwright-core` con `executablePath` (no se descargan navegadores).
- Trabaja solo en `recursos/evidencias/e2e/` (script, `package.json`) y escribe resultados/capturas ahí. **No modifiques el repo del Front.**
- Credenciales: nunca en archivos ni en capturas; si hacen falta, variables de entorno (`E2E_USER`, `E2E_PASS`). Con API simulada no hacen falta.

## Pasos
1. Lee los casos (`recursos/NN-casos-*.md`) y toma los de nivel `Pantalla` (y la suite de demo ★ si existe).
2. Prepara la carpeta: `npm init -y` y `npm i playwright-core` (una sola vez).
3. **API simulada con `page.route('**/api/**')`:** responde con datos inventados aplicando las reglas del ERS (p. ej. el sexto favorito devuelve el mensaje literal del acta con 409). Cada caso parte de un estado conocido de la simulación.
4. Un caso = una verificación observable. Selectores por rol/etiqueta/`aria-*` (p. ej. `input[type="password"]` si el label es ambiguo). **Espera por condición** (`waitFor`, `waitForFunction`), no `waitForTimeout` salvo animaciones.
5. Cada verificación registra `{caso, nombre, ok, detalle}` en un JSON (`e2e-resultados.json`) y guarda una captura recortada del área verificada (sin datos reales).
6. Mide la duración total con el reloj del script y guárdala en el JSON (no la escribas de memoria en el reporte).
7. Ejecuta con `node casos.js` y muestra la salida. Si falla, analiza si es la prueba o el producto antes de reportar bug.
8. Entrega: tabla caso → resultado y la advertencia obligatoria: **valida la pantalla, no el backend ni la BD**. Pasa los resultados a `/reporte-qa`.
