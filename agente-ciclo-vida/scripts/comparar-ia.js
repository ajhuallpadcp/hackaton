// F11 · Compara la revisión de un PR con Claude Code y con Azure OpenAI sobre EXACTAMENTE la misma carpeta de contexto.
// Solo lectura: no publica comentarios ni estados, no toca la cola ni estado\ (equivale a DRY_RUN).
// Uso: npm.cmd run build; node scripts\comparar-ia.js 11712 11729
'use strict';
const { mkdirSync, writeFileSync, rmSync } = require('fs');
const { join } = require('path');
const { config } = require('../dist/src/lib/config');
const { devops } = require('../dist/src/lib/devops');
const { prepararContexto } = require('../dist/src/lib/contexto');
const { revisarConClaude } = require('../dist/src/lib/claude');

const REPO = { id: 'ee721347-651b-4afc-85b5-a5565b8f12c2', nombre: 'Hackathon-Back-PV' };
const salida = join(__dirname, '..', 'estado', 'comparacion-ia');

(async () => {
  mkdirSync(salida, { recursive: true });
  const filas = [];
  for (const pr of process.argv.slice(2).map(Number)) {
    const info = await devops.json(config.proyectoNombre, `git/repositories/${REPO.id}/pullrequests/${pr}?api-version=7.1`);
    const t = { proyecto: config.proyectoNombre, repoId: REPO.id, repo: REPO.nombre, pr, commit: info.lastMergeSourceCommit.commitId, titulo: info.title, clave: `comparar-${pr}` };
    const c = await prepararContexto(t);
    try {
      for (const modo of ['claude', 'azure-openai']) {
        config.modoIa = modo;
        try {
          const r = await revisarConClaude(c.dir);
          writeFileSync(join(salida, `PR${pr}-${modo}.json`), JSON.stringify({ ...r, pr, commit: t.commit.slice(0, 7) }, null, 2), 'utf8');
          filas.push({ pr, modo, semaforo: r.revision.semaforo_global, reglas: r.revision.reglas.map((x) => `${x.regla}:${x.estado}`).join(' '),
            alertas: (r.revision.alertas ?? []).length, segundos: r.segundos, usd: r.costoUsd, modelo: r.modelo });
        } catch (e) { filas.push({ pr, modo, error: String(e.message).slice(0, 300) }); }
        console.log(JSON.stringify(filas[filas.length - 1]));
      }
    } finally { rmSync(c.dir, { recursive: true, force: true }); }
  }
  writeFileSync(join(salida, 'resumen.json'), JSON.stringify(filas, null, 2), 'utf8');
})().catch((e) => { console.error(e.message); process.exit(1); });
