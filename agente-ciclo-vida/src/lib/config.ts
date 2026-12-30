// Configuración leída de variables de entorno (local.settings.json en local, App Settings en Azure).
const env = (k: string, def = ""): string => process.env[k] ?? def;

export const config = {
  organizacion: env("DEVOPS_ORG", "dcpperu"),
  // Solo repos de demo (AGENTS.md, regla 2)
  prefijoRepos: env("REPOS_PREFIJO", "Hackathon-"),
  ramaExcluida: env("RAMA_EXCLUIDA", "refs/heads/produccion"), // eso es F5
  dryRun: env("DRY_RUN", "true").toLowerCase() !== "false",
  claudePath: env("CLAUDE_PATH", "claude"),
  claudeModelo: env("CLAUDE_MODELO", "sonnet"),
  presupuestoUsd: env("PRESUPUESTO_USD", "1"),
  timeoutMs: Number(env("TIMEOUT_MINUTOS", "5")) * 60_000,
  skillRevisionPr: env("SKILL_REVISION_PR", "D:\\Hackaton\\.claude\\skills\\revision-pr\\SKILL.md"),
  recursosDir: env("RECURSOS_DIR", "D:\\Hackaton\\recursos"),
  agentsMd: env("AGENTS_MD", "D:\\Hackaton\\AGENTS.md"),
  rotulo: "Revisión automática de trazabilidad (generada con IA). Una persona decide.",
  marca: "<!-- trazabilidad:revision-pr -->",

  // ── F4: pruebas E2E al completar un PR hacia certificación
  ramaCertificacion: env("RAMA_CERTIFICACION", "refs/heads/certificacion"),
  frontWorktree: env("FRONT_WORKTREE", "D:\\HACKATON\\_wt-front"),
  e2eDir: env("E2E_DIR", "D:\\HACKATON\\recursos\\evidencias\\e2e"),
  e2ePuerto: Number(env("E2E_PUERTO", "4300")),
  planId: Number(env("TEST_PLAN_ID", "13975")),
  suiteId: Number(env("TEST_SUITE_ID", "13977")),
  registrarRun: env("REGISTRAR_RUN", "D:\\Hackaton\\agente-ciclo-vida\\scripts\\registrar-run.ps1"),
  marcaE2e: "<!-- trazabilidad:e2e -->",
  rotuloE2e: "Pruebas automáticas de certificación (Playwright, API simulada). Una persona decide.",

  // ── F7: en Azure la Function solo encola ("encolar") y los Container Apps Jobs procesan ("worker").
  //    En local ("todo") la Function hace las dos cosas, como hasta ahora.
  modoTrabajo: env("MODO_TRABAJO", "todo") as "todo" | "encolar" | "worker" | "pc", // pc = híbrido: el PC procesa las colas de Azure
  // En Azure el Front se clona (no hay worktree) y el run se registra desde TypeScript (no hay PowerShell ni az CLI).
  frontRepo: env("FRONT_REPO", "Hackathon-Front-PV"),
  proyectoNombre: env("DEVOPS_PROYECTO", "DCP - Punto de Venta Comercial ERPSCOP"),

  // ── F11: proveedor de IA. "claude" = Claude Code CLI (lee la carpeta con Read/Grep/Glob);
  //    "azure-openai" = Azure OpenAI con identidad administrada (el contexto va dentro del mensaje).
  modoIa: env("MODO_IA", "claude") as "claude" | "azure-openai",
  aoaiEndpoint: env("AZURE_OPENAI_ENDPOINT").replace(/\/+$/, ""),
  aoaiDespliegue: env("AZURE_OPENAI_DEPLOYMENT", "gpt-5-5"),
  aoaiEsfuerzo: env("AZURE_OPENAI_REASONING", "medium"), // low | medium | high
  // Precio por millón de tokens (USD) para calcular el costo y respetar PRESUPUESTO_USD. gpt-5.5 Global Standard.
  aoaiPrecioEntrada: Number(env("AZURE_OPENAI_PRECIO_ENTRADA", "5")),
  aoaiPrecioSalida: Number(env("AZURE_OPENAI_PRECIO_SALIDA", "30")),
  aoaiMaxSalida: Number(env("AZURE_OPENAI_MAX_SALIDA", "12000")),

  // ── F5: matriz de trazabilidad al crear un PR hacia producción
  marcaMatriz: "<!-- trazabilidad:matriz -->",
  rotuloMatriz: "Matriz de trazabilidad y notas de versión (generadas automáticamente). Una persona decide; el agente no aprueba ni completa este PR.",
};
