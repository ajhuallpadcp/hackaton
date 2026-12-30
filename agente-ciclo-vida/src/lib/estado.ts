import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { agregarLinea, crearSiNoExiste, enNube, enPc, leerBlob, subirBlob } from "./nube";

// Carpeta estado/ en la raíz del proyecto (dist/src/lib -> ../../../estado). En Azure: ESTADO_DIR=/tmp/estado
// (copia de trabajo); la fuente de verdad es el contenedor "estado" de Blob Storage.
export const CARPETA_ESTADO = process.env.ESTADO_DIR ?? join(__dirname, "..", "..", "..", "estado");
const REVISADOS = join(CARPETA_ESTADO, "revisados.json");
const REVISIONES = join(CARPETA_ESTADO, "revisiones.jsonl");

export type EstadoRevision = "encolado" | "revisado" | "error";
type Registro = { estado: EstadoRevision; fecha: string; pr: number; repo: string; detalle?: string };

mkdirSync(CARPETA_ESTADO, { recursive: true });

// Escrituras en la nube que no se esperan en el momento: el worker las espera antes de terminar.
const pendientes = new Set<Promise<unknown>>();
function seguir(p: Promise<unknown>): void {
  const q = p.catch((e) => console.error(`estado: no se pudo guardar en Blob: ${e?.message ?? e}`)).finally(() => pendientes.delete(q));
  pendientes.add(q);
}
export async function esperarPendientes(): Promise<void> {
  while (pendientes.size) await Promise.all([...pendientes]);
}

// Cerrojo simple dentro del proceso: las funciones corren en el mismo worker de Node.
let cola: Promise<unknown> = Promise.resolve();
function enSerie<T>(fn: () => T): Promise<T> {
  const p = cola.then(fn);
  cola = p.catch(() => undefined);
  return p;
}

function leer(): Record<string, Registro> {
  if (!existsSync(REVISADOS)) return {};
  try { return JSON.parse(readFileSync(REVISADOS, "utf8")); } catch { return {}; }
}

export const claveRevision = (repoId: string, pr: number, commit: string) => `${repoId}/${pr}@${commit}`;
const blobClave = (clave: string) => `claves/${createHash("sha256").update(clave).digest("hex")}.json`;

/** Marca la clave como encolada si no existía. Devuelve false si ya estaba (duplicado). */
export function reservar(clave: string, pr: number, repo: string): Promise<boolean> {
  const reg: Registro & { clave: string } = { clave, estado: "encolado", fecha: new Date().toISOString(), pr, repo };
  if (enNube) return crearSiNoExiste(blobClave(clave), JSON.stringify(reg)); // atómico entre Function y jobs
  return enSerie(() => {
    const d = leer();
    if (d[clave]) return false;
    d[clave] = reg;
    writeFileSync(REVISADOS, JSON.stringify(d, null, 2), "utf8");
    return true;
  });
}

export function marcar(clave: string, estado: EstadoRevision, detalle?: string): Promise<void> {
  if (enNube) {
    return leerBlob(blobClave(clave)).then((t) => {
      const prev = t ? JSON.parse(t) : { clave, pr: 0, repo: "" };
      return subirBlob(blobClave(clave), JSON.stringify({ ...prev, estado, fecha: new Date().toISOString(), detalle }));
    });
  }
  return enSerie(() => {
    const d = leer();
    const prev = d[clave] ?? { pr: 0, repo: "" };
    d[clave] = { ...prev, estado, fecha: new Date().toISOString(), detalle } as Registro;
    writeFileSync(REVISADOS, JSON.stringify(d, null, 2), "utf8");
  });
}

function agregarRegistro(nombre: string, fila: Record<string, unknown>): void {
  const linea = JSON.stringify({ fecha: new Date().toISOString(), ...fila }) + "\n";
  if (enNube) seguir(agregarLinea(nombre, linea));
  if (!enNube || enPc) appendFileSync(join(CARPETA_ESTADO, nombre), linea, "utf8"); // en el PC, copia local para el dashboard
  actualizarDashboard();
}

export function registrarRevision(fila: Record<string, unknown>): void {
  agregarRegistro("revisiones.jsonl", fila);
}

/** Actividad de F4 (pruebas) y F5 (matriz) en actividad.jsonl; la lee el dashboard (F6). */
export function registrarEvento(fila: Record<string, unknown>): void {
  agregarRegistro("actividad.jsonl", fila);
}

/** Líneas JSON de un registro (revisiones.jsonl / actividad.jsonl), local o en Blob. */
export async function leerRegistro(nombre: string): Promise<any[]> {
  const texto = enNube ? await leerBlob(nombre) : (existsSync(join(CARPETA_ESTADO, nombre)) ? readFileSync(join(CARPETA_ESTADO, nombre), "utf8") : null);
  return (texto ?? "").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

/** Regenera dashboard/index.html (F6) en segundo plano; si falla, no afecta al agente. En Azure no se hace aquí:
 *  el dashboard se genera desde el estado en Blob (ver infra/LEEME-F7.md). */
export function actualizarDashboard(): void {
  if (enNube && !enPc) return;
  try {
    const hijo = spawn(process.execPath, [join(__dirname, "..", "..", "..", "dashboard", "generar.js")], { windowsHide: true, stdio: "ignore", detached: false });
    hijo.on("error", () => undefined);
  } catch { /* opcional */ }
}

/** Guarda un archivo en estado/ (y en Blob en modo nube). Devuelve la ruta local. */
export function guardarArchivo(nombre: string, contenido: string): string {
  const ruta = join(CARPETA_ESTADO, nombre);
  mkdirSync(join(ruta, ".."), { recursive: true });
  writeFileSync(ruta, contenido, "utf8");
  if (enNube) seguir(subirBlob(nombre.replace(/\\/g, "/"), contenido, nombre.endsWith(".md") ? "text/markdown; charset=utf-8" : "application/json; charset=utf-8"));
  return ruta;
}

/** Guarda el cuerpo de un evento recibido (eventos/ en local, blob eventos/ en Azure). */
export async function guardarEvento(nombre: string, cuerpo: unknown, carpetaLocal: string): Promise<void> {
  const texto = JSON.stringify(cuerpo, null, 2);
  if (enNube) { await subirBlob(`eventos/${nombre}`, texto); return; }
  mkdirSync(carpetaLocal, { recursive: true });
  writeFileSync(join(carpetaLocal, nombre), texto, "utf8");
}
