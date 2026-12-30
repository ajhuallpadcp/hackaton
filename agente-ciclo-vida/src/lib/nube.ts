// F7 · Modo nube: si existe STORAGE_ACCOUNT, el estado (deduplicación, registros, archivos) vive en Blob Storage
// y las credenciales salen de la identidad administrada (AZURE_CLIENT_ID). En local nada de esto se usa.
import { DefaultAzureCredential } from "@azure/identity";
import { BlobServiceClient, ContainerClient } from "@azure/storage-blob";

export const enNube = !!process.env.STORAGE_ACCOUNT;
/** Modo híbrido: el PC procesa las colas de Azure con el az login de la persona (no hay identidad administrada). */
export const enPc = process.env.MODO_TRABAJO === "pc";
/** Token de Azure DevOps, clonado del Front y run por API: solo en Azure (Function o jobs). */
export const usaIdentidad = enNube && !enPc;

let credencial: DefaultAzureCredential | null = null;
export function credencialAzure(): DefaultAzureCredential {
  // DefaultAzureCredential toma AZURE_CLIENT_ID para elegir la identidad administrada asignada por el usuario.
  credencial ??= new DefaultAzureCredential();
  return credencial;
}

let contenedor: ContainerClient | null = null;
/** Contenedor "estado" de la cuenta de Storage del agente. */
export function contenedorEstado(): ContainerClient {
  if (!enNube) throw new Error("contenedorEstado() solo en modo nube");
  contenedor ??= new BlobServiceClient(`https://${process.env.STORAGE_ACCOUNT}.blob.core.windows.net`, credencialAzure())
    .getContainerClient(process.env.CONTENEDOR_ESTADO ?? "estado");
  return contenedor;
}

/** Sube texto o binario (sobrescribe). */
export async function subirBlob(nombre: string, datos: string | Buffer, tipo = "application/json; charset=utf-8"): Promise<void> {
  const b = typeof datos === "string" ? Buffer.from(datos, "utf8") : datos;
  await contenedorEstado().getBlockBlobClient(nombre).uploadData(b, { blobHTTPHeaders: { blobContentType: tipo } });
}

/** Crea el blob solo si no existe (atómico). Devuelve false si ya existía. */
export async function crearSiNoExiste(nombre: string, texto: string): Promise<boolean> {
  try {
    await contenedorEstado().getBlockBlobClient(nombre).uploadData(Buffer.from(texto, "utf8"), {
      conditions: { ifNoneMatch: "*" },
      blobHTTPHeaders: { blobContentType: "application/json; charset=utf-8" },
    });
    return true;
  } catch (e: any) {
    if (e?.statusCode === 409 || e?.statusCode === 412) return false;
    throw e;
  }
}

/** Agrega una línea a un append blob (lo crea si hace falta). */
export async function agregarLinea(nombre: string, linea: string): Promise<void> {
  const ab = contenedorEstado().getAppendBlobClient(nombre);
  await ab.createIfNotExists({ blobHTTPHeaders: { blobContentType: "application/x-ndjson; charset=utf-8" } });
  await ab.appendBlock(Buffer.from(linea, "utf8"), Buffer.byteLength(linea, "utf8"));
}

/** F11 · Copia a una carpeta local los blobs de esos prefijos (para que el dashboard lea el estado de la nube). */
export async function descargarPrefijos(prefijos: string[], carpeta: string): Promise<number> {
  const { mkdirSync, writeFileSync } = await import("node:fs");
  const { dirname, join } = await import("node:path");
  let n = 0;
  for (const prefijo of prefijos) {
    for await (const b of contenedorEstado().listBlobsFlat({ prefix: prefijo })) {
      const destino = join(carpeta, ...b.name.split("/"));
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, await contenedorEstado().getBlobClient(b.name).downloadToBuffer());
      n++;
    }
  }
  return n;
}

/** Texto de un blob; null si no existe. */
export async function leerBlob(nombre: string): Promise<string | null> {
  try {
    return (await contenedorEstado().getBlobClient(nombre).downloadToBuffer()).toString("utf8");
  } catch (e: any) {
    if (e?.statusCode === 404) return null;
    throw e;
  }
}
