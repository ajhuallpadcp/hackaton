// F11 · IA con Azure OpenAI (MODO_IA=azure-openai). Sin claves: token de Entra ID (identidad administrada en Azure,
// az login en el PC). Como el modelo no tiene herramientas para leer archivos, el contexto de la carpeta va dentro
// del mensaje, recortado para que el costo máximo (entrada + salida) no supere el presupuesto de la ejecución.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { config } from "./config";
import { credencialAzure } from "./nube";

const ALCANCE = "https://cognitiveservices.azure.com/.default";
const CARACTERES_POR_TOKEN = 3.2; // estimación conservadora para español y código
// Orden de prioridad de los archivos de la carpeta: lo que más pesa en la decisión va primero.
const PRIORIDAD = [/^pr\.json$/, /^pbi\.md$/, /^ers\.md$/, /^diff\.patch$/, /^testplan\.json$/, /^casos\.md$/, /^diseno\.md$/,
  /^AGENTS\.md$/, /^cambios\//, /^destino\//, /^base\//];

function archivos(dir: string): string[] {
  const out: string[] = [];
  const recorrer = (d: string) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) recorrer(p); else out.push(relative(dir, p).replace(/\\/g, "/"));
    }
  };
  recorrer(dir);
  const rango = (r: string) => { const i = PRIORIDAD.findIndex((x) => x.test(r)); return i < 0 ? PRIORIDAD.length : i; };
  return out.sort((a, b) => rango(a) - rango(b) || a.localeCompare(b));
}

/** Contenido de la carpeta como texto, hasta maxCaracteres. Los archivos que no caben se listan como omitidos. */
export function contextoComoTexto(dir: string, maxCaracteres: number): { texto: string; omitidos: string[] } {
  let texto = "", omitidos: string[] = [];
  for (const r of archivos(dir)) {
    const cont = readFileSync(join(dir, r), "utf8");
    const bloque = `\n===== ARCHIVO: ${r} =====\n${cont}\n`;
    if (texto.length + bloque.length > maxCaracteres) { omitidos.push(r); continue; }
    texto += bloque;
  }
  if (omitidos.length) texto += `\n===== ARCHIVOS OMITIDOS POR TAMAÑO (no los viste: dilo si afectan la decisión) =====\n${omitidos.join("\n")}\n`;
  return { texto, omitidos };
}

/** Misma firma y resultado que ejecutarClaude: JSON validado, costo, segundos y modelo. */
export async function ejecutarAzureOpenai<T>(dir: string, prompt: string, valido: (j: any) => boolean, opciones: { presupuestoUsd?: string } = {}):
  Promise<{ json: T; costoUsd: number; turnos: number; segundos: number; modelo: string }> {
  if (!config.aoaiEndpoint) throw new Error("Falta AZURE_OPENAI_ENDPOINT (MODO_IA=azure-openai)");
  const presupuesto = Number(opciones.presupuestoUsd ?? config.presupuestoUsd);
  // Tope: la salida máxima se reserva primero; lo que sobra del presupuesto define cuánta entrada cabe.
  const maxSalida = Math.min(config.aoaiMaxSalida, Math.floor((presupuesto * 0.4 * 1e6) / config.aoaiPrecioSalida));
  const tokensEntrada = Math.floor(((presupuesto - (maxSalida * config.aoaiPrecioSalida) / 1e6) * 1e6) / config.aoaiPrecioEntrada);
  const maxCaracteres = Math.max(20_000, Math.floor(tokensEntrada * CARACTERES_POR_TOKEN) - prompt.length - 2_000);
  const { texto } = contextoComoTexto(dir, maxCaracteres);

  const sistema = "Eres un revisor de trazabilidad de software. No tienes herramientas: todo el contexto está en el mensaje del usuario, " +
    "con un bloque por archivo (===== ARCHIVO: ruta =====). Cuando las instrucciones digan 'lee' o 'busca' un archivo, usa ese bloque. " +
    "Responde SOLO con un objeto JSON válido, sin texto antes ni después.";
  const usuario = `${prompt}\n\nCONTENIDO DE LA CARPETA DE CONTEXTO:\n${texto}`;

  const inicio = Date.now();
  const tok = await credencialAzure().getToken(ALCANCE);
  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), config.timeoutMs);
  let r: Response;
  try {
    r = await fetch(`${config.aoaiEndpoint}/openai/v1/chat/completions`, {
      method: "POST", signal: ctrl.signal,
      headers: { Authorization: `Bearer ${tok.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.aoaiDespliegue,
        messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }],
        response_format: { type: "json_object" },
        max_completion_tokens: maxSalida,
        reasoning_effort: config.aoaiEsfuerzo,
      }),
    });
  } catch (e: any) {
    throw new Error(e?.name === "AbortError" ? `Azure OpenAI superó ${config.timeoutMs / 60000} min y se detuvo` : `Azure OpenAI: ${e?.message ?? e}`);
  } finally { clearTimeout(reloj); }
  const cuerpo: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Azure OpenAI ${r.status}: ${String(cuerpo?.error?.message ?? "").slice(0, 300)}`);

  const u = cuerpo.usage ?? {};
  const cacheados = Number(u.prompt_tokens_details?.cached_tokens ?? 0);
  const costoUsd = ((Number(u.prompt_tokens ?? 0) - cacheados) * config.aoaiPrecioEntrada + cacheados * config.aoaiPrecioEntrada * 0.1 +
    Number(u.completion_tokens ?? 0) * config.aoaiPrecioSalida) / 1e6;
  const contenido = String(cuerpo.choices?.[0]?.message?.content ?? "");
  const ini = contenido.indexOf("{"), fin = contenido.lastIndexOf("}");
  if (ini < 0 || fin < ini) throw new Error(`la respuesta no trae JSON (finish_reason=${cuerpo.choices?.[0]?.finish_reason})`);
  const json = JSON.parse(contenido.slice(ini, fin + 1)) as T;
  if (!valido(json)) throw new Error("JSON de respuesta incompleto");
  return {
    json, costoUsd: Math.round(costoUsd * 10000) / 10000, turnos: 1,
    segundos: Math.round((Date.now() - inicio) / 100) / 10,
    modelo: `azure-openai:${cuerpo.model ?? config.aoaiDespliegue}`,
  };
}
