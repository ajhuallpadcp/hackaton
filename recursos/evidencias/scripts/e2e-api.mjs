// Prueba E2E del API de favoritos contra https://localhost:7066 (BD dbscopDC). Credenciales por variables de entorno.
import { execFileSync } from 'node:child_process';

const BASE = 'https://localhost:7066/api/v1';
const DBSH = process.env.DBSH;
let ok = 0, fail = 0;
const check = (nombre, cond, extra = '') => { (cond ? ok++ : fail++); console.log(`${cond ? 'PASS' : 'FAIL'}  ${nombre}${extra ? '  -> ' + extra : ''}`); };
const sql = q => execFileSync('bash', [DBSH, 'dbscopDC', q], { encoding: 'utf8' });
const filas = out => out.split('\n').map(s => s.trim()).filter(s => /^\d+$/.test(s)).map(Number);

const login = await fetch(`${BASE}/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ userName: process.env.E2E_USER, password: process.env.E2E_PASS }),
});
if (!login.ok) { console.log('LOGIN FALLO', login.status, (await login.text()).slice(0, 200)); process.exit(2); }
const lj = await login.json();
const token = lj.token ?? lj.Token;
const principalId = Number(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).sub);
console.log('LOGIN OK  principalId =', principalId, ' sucursal =', lj.idSucursal ?? lj.IdSucursal, ' empresa =', lj.empresa ?? lj.Empresa);

const api = (m, p, body) => fetch(`${BASE}${p}`, {
  method: m, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: body ? JSON.stringify(body) : undefined,
});
const listar = async () => (await (await api('GET', '/ventas/favoritos')).json());
const ids = l => l.map(f => f.idArticulo);
const limpiar = async () => { for (const f of await listar()) await api('DELETE', `/ventas/favoritos/${f.idArticulo}`); };
const detalle = async r => { try { const j = await r.json(); return j.detail ?? j.description ?? JSON.stringify(j); } catch { return ''; } };

try {
  await limpiar();
  sql(`DELETE FROM dbo.UsuarioArticuloFavorito WHERE PrincipalId=${principalId}`);

  // Artículos con precio en la sucursal (buscador real)
  const busq = await (await api('GET', '/articulos-venta?descripcion=a&pageSize=50')).json();
  const conPrecio = busq.items.map(i => i.idArticulo);
  check('el buscador devuelve al menos 8 artículos con precio', conPrecio.length >= 8, `${conPrecio.length}`);
  const [a1, a2, a3, a4, a5, a6, a7] = conPrecio;

  // CP-003: sin favoritos
  let l = await listar();
  check('CP-003  sin favoritos -> lista vacía', Array.isArray(l) && l.length === 0);

  // CP-004/011: agregar 5 en orden
  for (const a of [a3, a1, a2, a4]) { const r = await api('POST', '/ventas/favoritos', { idArticulo: a }); check(`agregar ${a} -> 204`, r.status === 204, r.status); }
  const r5 = await api('POST', '/ventas/favoritos', { idArticulo: a5 });
  check('CP-011  quinto favorito (4->5) -> 204', r5.status === 204, r5.status);
  l = await listar();
  check('CP-002  orden de alta, no alfabético', JSON.stringify(ids(l)) === JSON.stringify([a3, a1, a2, a4, a5]), ids(l).join(','));
  check('favoritos con precio: sinPrecio=false y artículo completo', l.every(f => f.sinPrecio === false && f.articulo && f.articulo.precioVenta >= 0));

  // CP-012/014: sexto
  const r6 = await api('POST', '/ventas/favoritos', { idArticulo: a6 });
  const m6 = await detalle(r6);
  check('CP-014  sexto favorito -> 409', r6.status === 409, r6.status);
  check('CP-014  mensaje exacto del backend', m6 === 'Máximo 5 favoritos. Quita uno para agregar otro.', m6);
  check('CP-012  siguen 5 favoritos sin cambios', ids(await listar()).length === 5);

  // CP-008: repetir uno existente
  const rd = await api('POST', '/ventas/favoritos', { idArticulo: a1 });
  l = await listar();
  check('CP-008  repetir favorito existente -> 204 sin duplicar', rd.status === 204 && l.length === 5, `${rd.status}/${l.length}`);

  // CP-013: quitar y volver a agregar
  const rq = await api('DELETE', `/ventas/favoritos/${a2}`);
  const rn = await api('POST', '/ventas/favoritos', { idArticulo: a6 });
  l = await listar();
  check('CP-013  5->4->5: quitar y agregar otro', rq.status === 204 && rn.status === 204 && l.length === 5, `${rq.status}/${rn.status}/${l.length}`);
  check('CP-013  el nuevo queda al final', ids(l).at(-1) === a6 && !ids(l).includes(a2), ids(l).join(','));

  // CP-009/010/031
  check('CP-009  idArticulo 0 -> 400', (await api('POST', '/ventas/favoritos', { idArticulo: 0 })).status === 400);
  check('CP-009  idArticulo -1 -> 400', (await api('POST', '/ventas/favoritos', { idArticulo: -1 })).status === 400);
  check('CP-010  artículo inexistente -> 404', (await api('POST', '/ventas/favoritos', { idArticulo: 999999999 })).status === 404);
  check('DELETE de un no-favorito es idempotente -> 204', (await api('DELETE', '/ventas/favoritos/999999999')).status === 204);
  const inactivo = filas(sql(`SET NOCOUNT ON; SELECT TOP 1 IdArticulo FROM dbo.Articulo WHERE Estado<>'A'`))[0];
  check('CP-031  agregar artículo inactivo -> 404', (await api('POST', '/ventas/favoritos', { idArticulo: inactivo })).status === 404, `idArticulo ${inactivo}`);

  // CP-028/029/030: purga de desactivados (sin tocar dbo.Articulo: se inserta una fila del inactivo en MI tabla)
  await api('DELETE', `/ventas/favoritos/${a6}`);                       // quedan 4 activos
  sql(`INSERT INTO dbo.UsuarioArticuloFavorito (PrincipalId,IdArticulo,FechaAlta) VALUES (${principalId},${inactivo},GETDATE())`); // 5 filas, una inactiva
  const rp = await api('POST', '/ventas/favoritos', { idArticulo: a7 });
  check('CP-029  con 4 activos + 1 desactivado se puede marcar otro (sin mensaje de máximo)', rp.status === 204, `${rp.status} ${rp.status === 409 ? await detalle(rp) : ''}`);
  const filasInactivo = filas(sql(`SET NOCOUNT ON; SELECT COUNT(*) FROM dbo.UsuarioArticuloFavorito WHERE PrincipalId=${principalId} AND IdArticulo=${inactivo}`))[0];
  check('CP-028/030  la fila del desactivado se BORRÓ (no vuelve al reactivarse)', filasInactivo === 0, `filas=${filasInactivo}`);
  check('CP-029  quedan exactamente 5 favoritos activos', (await listar()).length === 5);
  await limpiar();

  // CP-020: favorito sin precio en la sucursal
  const offline = new Set((await (await api('GET', '/articulos-venta/offline')).json()).map(i => i.idArticulo));
  const activos = filas(sql(`SET NOCOUNT ON; SELECT TOP 600 IdArticulo FROM dbo.Articulo WHERE Estado='A' ORDER BY IdArticulo`));
  const sinPrecio = activos.find(id => !offline.has(id));
  if (sinPrecio === undefined) console.log('SKIP  CP-020: todos los artículos activos tienen precio en esta sucursal');
  else {
    await api('POST', '/ventas/favoritos', { idArticulo: a1 });
    const rs = await api('POST', '/ventas/favoritos', { idArticulo: sinPrecio });
    l = await listar();
    const f = l.find(x => x.idArticulo === sinPrecio);
    check('CP-020  favorito sin precio -> 204, sinPrecio=true, artículo null y descripción', rs.status === 204 && f?.sinPrecio === true && f.articulo === null && !!f.descripcion, JSON.stringify(f));
    check('CP-020  el favorito con precio sigue normal', l.find(x => x.idArticulo === a1)?.sinPrecio === false);
    await limpiar();
  }

  // Sin token
  const sin = await fetch(`${BASE}/ventas/favoritos`);
  check('sin token -> 401', sin.status === 401, sin.status);
} finally {
  await limpiar().catch(() => {});
  sql(`DELETE FROM dbo.UsuarioArticuloFavorito WHERE PrincipalId=${principalId}`);
  const resto = filas(sql(`SET NOCOUNT ON; SELECT COUNT(*) FROM dbo.UsuarioArticuloFavorito`))[0];
  console.log(`LIMPIEZA: filas restantes en dbo.UsuarioArticuloFavorito = ${resto}`);
}
console.log(`\nRESUMEN: ${ok} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
