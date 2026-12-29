# Paquete de la exposición · Hackathon IA · RF-VTA-12

Todo lo que se usó para preparar la exposición de QA (Alexander), listo para copiar a otra máquina.

## 1. Entregables (raíz de esta carpeta)

| Archivo | Qué es |
|---|---|
| `Hackathon_IA_DCP.pptx` | Presentación del equipo (25 diapositivas, 16:9, identidad dcp.pe). |
| `Guion_Exposicion_Alexander.docx` / `.pdf` | Guion de Alexander (34 págs.): de dónde salen los casos, diapositiva por diapositiva, qué decir, explicación y preguntas. |
| `Guia_QA_RF-VTA-12.docx` / `.pdf` | Guía completa de la fase de QA con toda la evidencia (24 páginas). |
| `Catalogo_Casos_RF-VTA-12.docx` / `.pdf` | Catálogo de los 39 casos de prueba (reconstruido el 27/11 desde el ERS; también en `recursos\evidencias\catalogo-casos-rf-vta-12.csv`). |
| `CONTEXTO.md` + `CLAUDE.md` | Contexto del proyecto para Claude Code: si abres Claude Code en esta carpeta, lo carga solo. |

## 2. Estructura de `recursos\`

```
recursos\
├── logo-dcp.png                      Logo oficial (descargado de dcp.pe)
├── Acta_Reunion_012-2026_*.docx/.pdf Acta simulada del cliente ficticio
├── Hackathon_IA_Ciclo_de_Vida_*.pdf  Documento base del ciclo de vida (v6)
├── evidencias\
│   ├── capturas\                     CP-*.png (Playwright), ado-*.png (Azure DevOps), OBS-01
│   ├── e2e\                          Scripts Node: pruebas Playwright, guía y guion Word
│   │   ├── casos-rf-vta-12.js        Suite Playwright (7 verificaciones) → capturas + e2e-resultados.json
│   │   ├── mock-api.js               API simulada (page.route) con datos ficticios
│   │   ├── evidencia.js              Arma las tarjetas de evidencia
│   │   ├── obs-subtotal.js           Observación OBS-01
│   │   ├── generar-guia.js           Genera Guia_QA_RF-VTA-12.docx
│   │   ├── generar-guion.js          Genera Guion_Exposicion_Alexander.docx
│   │   └── generar-catalogo.js       Genera el catálogo de 39 casos (.docx y .csv)
│   ├── ado\                          Scripts de capturas de Azure DevOps (requieren iniciar sesión a mano)
│   ├── unit-front.txt                Resultado de npm test (565/565)
│   ├── verificacion-backend.md       Revisión del backend regla por regla (archivo y línea)
│   ├── e2e-resultados.json           Resultado de la última corrida Playwright
│   └── borradores-ado.md             Borradores aprobados de comentarios y PR
└── presentacion\
    ├── generar-ppt.js                Genera Hackathon_IA_DCP.pptx (v2)
    ├── recursos-graficos.js          Fondos, íconos y consolas
    ├── ilustracion-ia.js             Ilustraciones de robots (portada y separadores)
    ├── graficos-qa.js                Íconos de herramientas y fragmento de código Playwright
    ├── logo-variantes.js             Logo sin recuadro para fondos oscuros y claros
    ├── apply_theme.js                Aplica los colores de marca al tema del .pptx
    ├── img\                          Todos los gráficos generados
    ├── miniaturas\                   Imagen de cada diapositiva (la usa el guion)
    └── generar-ppt-v1.js             Versión anterior (solo respaldo)
```

## 3. Instalar en la otra máquina

Requisitos: **Node.js 20 o superior**, **Microsoft Edge**, y (opcional, para exportar a PDF) **Word y PowerPoint**.

```powershell
cd <esta carpeta>\recursos\evidencias\e2e
npm install            # playwright-core, docx
cd ..\..\presentacion
npm install            # pptxgenjs, jszip, react, react-dom, react-icons
```

Los scripts usan Edge en `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`.
Si en la otra máquina está en otra ruta, cambia la constante `EDGE` al inicio de cada script.

## 4. Regenerar los entregables

```powershell
# Presentación
cd recursos\presentacion
node recursos-graficos.js; node logo-variantes.js; node ilustracion-ia.js; node graficos-qa.js
node generar-ppt.js                 # escribe ..\..\Hackathon_IA_DCP.pptx

# Guía de QA y guion
cd ..\evidencias\e2e
node generar-guia.js                # escribe ..\..\..\Guia_QA_RF-VTA-12.docx
node generar-guion.js               # escribe ..\..\..\Guion_Exposicion_Alexander.docx
node generar-catalogo.js            # escribe ..\..\..\Catalogo_Casos_RF-VTA-12.docx y el .csv
```

Al abrir los .docx en Word, el índice se actualiza con clic derecho → Actualizar campos.
**Importante:** regenerar el .pptx lo reescribe completo; si el equipo ya editó la presentación a mano, haz una copia antes.

## 5. Demo en vivo de Playwright

1. Clonar el Front de prueba desde Azure DevOps (proyecto *DCP - Punto de Venta Comercial ERPSCOP*, repo **Hackathon-Front-PV**, rama `certificacion`).
2. En el repo: `npm install` y luego `npm start` (espera "Local: http://localhost:4200").
3. En `recursos\evidencias\e2e`: `node casos-rf-vta-12.js` → 7/7 verificaciones en ~24 s y las tarjetas en `capturas\`.

No necesita VPN ni base de datos: la API se simula con datos ficticios.

## 6. Estado en Azure DevOps (al 27/11/2026)

- PBI 13963 en **Done** · tareas 13964–13966 en Done.
- Test Plan 13975, suite 13977: **6 Passed** (CP-001, 004, 012, 016, 022, 032) · **2 Blocked** (CP-028, CP-037).
- Bug **13978** (permiso PuntoDeVenta) vinculado al PBI y al Test Case 13974.
- PR completados: 11314/11315 (desarrollo), 11316/11317 (certificación), 11324/11325 (producción).

## 7. Seguridad

- **No incluido a propósito:** `node_modules` (se reinstala), los repositorios de código (se clonan de Azure DevOps) y la carpeta `edge-perfil` (tenía la sesión de Azure DevOps).
- No hay contraseñas ni tokens en ningún archivo de este paquete. Todos los datos son ficticios.
- Los scripts de `evidencias\ado\` abren Edge para que **la persona inicie sesión a mano**; nunca escriben credenciales.
