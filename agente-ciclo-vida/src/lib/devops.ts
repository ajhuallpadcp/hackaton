import { exec } from "node:child_process";
import { promisify } from "node:util";
import { config } from "./config";
import { credencialAzure, usaIdentidad } from "./nube";

const sh = promisify(exec);
const RECURSO_DEVOPS = "499b84ac-1321-427f-aa17-267ca6975798";

// En local: token de la sesión de Azure CLI (sin PAT). En Azure (F7): identidad administrada.
let cache: { token: string; vence: number } | null = null;
export async function token(): Promise<string> {
  if (cache && Date.now() < cache.vence - 5 * 60_000) return cache.token;
  if (usaIdentidad) {
    const t = await credencialAzure().getToken(`${RECURSO_DEVOPS}/.default`);
    cache = { token: t.token, vence: t.expiresOnTimestamp };
    return cache.token;
  }
  const { stdout } = await sh(
    `az account get-access-token --resource ${RECURSO_DEVOPS} --query "{t:accessToken,e:expires_on}" -o json`,
    { windowsHide: true, timeout: 60_000 },
  );
  const j = JSON.parse(stdout);
  cache = { token: j.t, vence: Number(j.e) * 1000 || Date.now() + 30 * 60_000 };
  return cache.token;
}

/** Cabecera Authorization. F11: en los Container Apps Jobs, ADO_PAT llega como secreto de Key Vault (nunca en archivos). */
export async function autorizacion(): Promise<string> {
  const pat = process.env.ADO_PAT;
  if (pat) return `Basic ${Buffer.from(`:${pat}`).toString("base64")}`;
  return `Bearer ${await token()}`;
}

const base = (proyecto: string) => `https://dev.azure.com/${config.organizacion}/${encodeURIComponent(proyecto)}/_apis`;

async function llamar(metodo: string, url: string, cuerpo?: unknown): Promise<Response> {
  const r = await fetch(url, {
    method: metodo,
    headers: { Authorization: await autorizacion(), "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(`${metodo} ${url.split("?")[0]} -> ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r;
}

export const devops = {
  json: async <T = any>(proyecto: string, ruta: string): Promise<T> =>
    (await llamar("GET", `${base(proyecto)}/${ruta}`)).json() as Promise<T>,
  /** Texto de un archivo; null si no existe en ese commit. Se decodifica como UTF-8. */
  archivo: async (proyecto: string, repoId: string, ruta: string, commit: string): Promise<string | null> => {
    const u = `${base(proyecto)}/git/repositories/${repoId}/items?path=${encodeURIComponent(ruta)}` +
      `&versionDescriptor.version=${commit}&versionDescriptor.versionType=commit&includeContent=true&api-version=7.1`;
    try {
      const buf = Buffer.from(await (await llamar("GET", u)).arrayBuffer());
      return buf.toString("utf8").replace(/^\uFEFF/, "");
    } catch { return null; }
  },
  post: async <T = any>(proyecto: string, ruta: string, cuerpo: unknown): Promise<T> =>
    (await llamar("POST", `${base(proyecto)}/${ruta}`, cuerpo)).json() as Promise<T>,
  patch: async <T = any>(proyecto: string, ruta: string, cuerpo: unknown): Promise<T> =>
    (await llamar("PATCH", `${base(proyecto)}/${ruta}`, cuerpo)).json() as Promise<T>,
  /** Sube un binario (p. ej. una captura como adjunto de un PR). */
  binario: async <T = any>(proyecto: string, ruta: string, datos: Buffer): Promise<T> => {
    const u = `${base(proyecto)}/${ruta}`;
    const r = await fetch(u, {
      method: "POST",
      headers: { Authorization: await autorizacion(), "Content-Type": "application/octet-stream" },
      body: new Uint8Array(datos),
    });
    if (!r.ok) throw new Error(`POST ${u.split("?")[0]} -> ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.json() as Promise<T>;
  },
};

/** URL de la web de Azure DevOps (no de la API) para enlaces en comentarios. */
export const webProyecto = (proyecto: string) => `https://dev.azure.com/${config.organizacion}/${encodeURIComponent(proyecto)}`;
