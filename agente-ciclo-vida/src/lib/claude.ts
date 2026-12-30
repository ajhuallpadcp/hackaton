import { spawn, execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { config } from "./config";
import { ejecutarAzureOpenai } from "./azureOpenai";

export type Revision = {
  semaforo_global: "VERDE" | "AMARILLO" | "ROJO";
  resumen: string;
  requisito?: string;
  version_ers?: string;
  reglas: { regla: string; estado: string; evidencia?: string[]; nota?: string }[];
  impacto?: Record<string, { nivel: string; nota: string }>;
  alertas?: string[];
  preguntas?: string[];
};
export type ResultadoClaude = { revision: Revision; costoUsd: number; turnos: number; segundos: number; modelo: string };

function promptRevision(): string {
  const skill = readFileSync(config.skillRevisionPr, "utf8").replace(/^---[\s\S]*?---\s*/, "");
  return `Sigue exactamente estas instrucciones de revisión y responde solo con el JSON.\n\n${skill}\n\n` +
    "Revisa el PR cuya información está en la carpeta actual.";
}

function matarArbol(pid?: number) {
  if (!pid) return;
  if (process.platform === "win32") execFile("taskkill", ["/pid", String(pid), "/t", "/f"], () => undefined);
  else try { process.kill(pid, "SIGKILL"); } catch { /* ya terminó */ }
}

/** Ejecuta la skill revision-pr con permisos de solo lectura, tope de costo y de tiempo. */
export async function revisarConClaude(dir: string): Promise<ResultadoClaude> {
  const r = await ejecutarClaude<Revision>(dir, promptRevision(), (j) =>
    ["VERDE", "AMARILLO", "ROJO"].includes(j.semaforo_global) && Array.isArray(j.reglas));
  return { ...r, revision: r.json };
}

/** Prompt de una skill (sin frontmatter) para que responda solo con JSON sobre la carpeta actual. */
export function promptSkill(ruta: string, tarea: string): string {
  const skill = readFileSync(ruta, "utf8").replace(/^---[\s\S]*?---\s*/, "");
  return `Sigue exactamente estas instrucciones y responde solo con el JSON.\n\n${skill}\n\n${tarea}`;
}

/** claude -p genérico: solo lectura (Read/Grep/Glob), sin MCP, con tope de costo y de tiempo; devuelve el JSON de la respuesta. */
export function ejecutarClaude<T>(dir: string, prompt: string, valido: (j: any) => boolean, opciones: { presupuestoUsd?: string } = {}):
  Promise<{ json: T; costoUsd: number; turnos: number; segundos: number; modelo: string }> {
  // F11 · MODO_IA=azure-openai: mismo prompt (skill), misma validación del JSON y mismo tope de costo.
  if (config.modoIa === "azure-openai") return ejecutarAzureOpenai<T>(dir, prompt, valido, opciones);
  const args = [
    "-p", "--model", config.claudeModelo, "--output-format", "json",
    "--max-budget-usd", opciones.presupuestoUsd ?? config.presupuestoUsd,
    "--tools", "Read,Grep,Glob", "--allowedTools", "Read,Grep,Glob",
    "--strict-mcp-config", "--disable-slash-commands", "--no-session-persistence",
  ];
  const inicio = Date.now();
  return new Promise((resolve, reject) => {
    const hijo = spawn(config.claudePath, args, { cwd: dir, windowsHide: true });
    let out = "", err = "";
    const reloj = setTimeout(() => { matarArbol(hijo.pid); reject(new Error(`claude superó ${config.timeoutMs / 60000} min y se detuvo`)); }, config.timeoutMs);
    hijo.stdout.on("data", (d) => (out += d));
    hijo.stderr.on("data", (d) => (err += d));
    hijo.on("error", (e) => { clearTimeout(reloj); reject(e); });
    hijo.on("close", (codigo) => {
      clearTimeout(reloj);
      try {
        const j = JSON.parse(out);
        if (j.is_error) throw new Error(`claude devolvió error: ${String(j.result ?? j.subtype).slice(0, 300)}`);
        const texto = String(j.result ?? "");
        const ini = texto.indexOf("{"), fin = texto.lastIndexOf("}");
        if (ini < 0 || fin < ini) throw new Error("la respuesta no trae JSON");
        const json = JSON.parse(texto.slice(ini, fin + 1)) as T;
        if (!valido(json)) throw new Error("JSON de respuesta incompleto");
        resolve({
          json,
          costoUsd: Number(j.total_cost_usd ?? 0),
          turnos: Number(j.num_turns ?? 0),
          segundos: Math.round((Date.now() - inicio) / 100) / 10,
          modelo: Object.keys(j.modelUsage ?? {}).join(",") || config.claudeModelo,
        });
      } catch (e: any) {
        reject(new Error(`${e.message} (código ${codigo}) ${err.slice(0, 300)}`));
      }
    });
    hijo.stdin.end(prompt, "utf8");
  });
}
