// API simulada (datos ficticios) para probar RF-VTA-12 sin base de datos.
// Intercepta TODAS las llamadas a /api/** con page.route. Estado de favoritos en memoria, por usuario.
'use strict';

const ARTICULOS = [
  { id: 101, desc: 'Azúcar rubia 1 kg',       precio: 4.50 },
  { id: 102, desc: 'Arroz extra 1 kg',        precio: 4.00 },
  { id: 103, desc: 'Aceite vegetal 1 L',      precio: 9.90 },
  { id: 104, desc: 'Pan de molde 600 g',      precio: 7.50 },
  { id: 105, desc: 'Gaseosa 500 ml',          precio: 2.50 },
  { id: 106, desc: 'Leche entera 1 L',        precio: 4.20 },
  { id: 107, desc: 'Fideos tallarín 500 g',   precio: 3.20 },
  { id: 108, desc: 'Atún en lata 170 g',      precio: 6.80 },
].map(a => ({
  idArticulo: a.id, codBarra: `775000000${a.id}`, descripcion: a.desc, foto: null,
  unidad: 'UND', idUnidad: 1, precioVenta: a.precio, valorVenta: +(a.precio / 1.18).toFixed(2),
  valorFacial: a.precio, idListaPrecio: 1, flagExonerado: false, stockDisponible: 50,
  descuentoPorcent: 0, descuentoMonto: 0, precioOriginal: a.precio,
}));

// Usuarios ficticios. Contraseña irrelevante: el mock acepta cualquiera.
// Permisos (EPoliticaPOS real): PuntoDeVenta=8008, Ventas=8009, CrearFactura=8100, CrearBoleta=8101.
const PERMISOS_CAJERO = [8006, 8007, 8008, 8009, 8010, 8100, 8101, 8111, 8200];
const USUARIOS = {
  'cajero.demo':    { idUser: 9001, idTrabajador: 501, nombre: 'CAJERO DEMO UNO', permisos: PERMISOS_CAJERO },
  'cajero2.demo':   { idUser: 9002, idTrabajador: 502, nombre: 'CAJERO DEMO DOS', permisos: PERMISOS_CAJERO },
  'cajero3.demo':   { idUser: 9003, idTrabajador: 503, nombre: 'CAJERO DEMO TRES', permisos: PERMISOS_CAJERO },
  // CP-037 / Bug 13978: solo CrearFactura (sin PuntoDeVenta ni CrearBoleta).
  'cajero.factura': { idUser: 9004, idTrabajador: 504, nombre: 'CAJERO SOLO FACTURA', permisos: [8006, 8007, 8009, 8010, 8100, 8111] },
};
const POR_ID = Object.fromEntries(Object.values(USUARIOS).map(u => [u.idUser, u]));

// Configuración de formularios igual al fallback del Front (form-config.service.ts).
const cc = (id, campo, etiqueta, requerido, orden, visible = true) => ({ id, campo, etiqueta, visible, requerido, orden, valorDefecto: null });
const FORM_CONFIG = {
  PEDIDOS: { id: 0, codigo: 'PEDIDOS', nombre: 'Formulario de Pedidos', campos: [
    cc(1, 'cliente', 'Cliente', true, 1), cc(3, 'vendedor', 'Vendedor', false, 3),
    cc(4, 'fechaPedido', 'Fecha de Pedido', false, 4), cc(5, 'fechaEntrega', 'Fecha de Entrega', false, 5),
    cc(6, 'moneda', 'Moneda', true, 6), cc(7, 'formaPago', 'Forma de Pago', true, 7),
    cc(8, 'observaciones', 'Observaciones', false, 8), cc(9, 'ordenCompra', 'Orden de Compra', false, 9, false),
    cc(10, 'incluyeIgv', 'Incluye IGV', false, 10) ] },
  VENTAS: { id: 0, codigo: 'VENTAS', nombre: 'Formulario de Ventas', campos: [
    cc(1, 'tipoDocumento', 'Tipo de documento', true, 1), cc(2, 'serie', 'Serie', true, 2),
    cc(3, 'correlativo', 'Correlativo', false, 3), cc(4, 'fechaEmision', 'Fecha de emisión', false, 4),
    cc(5, 'subdiario', 'Subdiario', true, 5), cc(6, 'motivoNota', 'Motivo de la nota', true, 6),
    cc(7, 'documentoReferencia', 'Documento de referencia', true, 7), cc(8, 'moneda', 'Moneda', true, 8),
    cc(9, 'tipoCambio', 'Tipo de cambio', true, 9), cc(10, 'cliente', 'Cliente', true, 10),
    cc(11, 'vendedor', 'Vendedor', false, 11), cc(12, 'descuentoGlobal', 'Descuento global', false, 12),
    cc(13, 'formaPago', 'Forma de pago', true, 13), cc(14, 'observacion', 'Observación', false, 14) ] },
};
const MAX = 5;
const MSG_MAX = 'Máximo 5 favoritos. Quita uno para agregar otro.';

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function fakeJwt(u) {
  const exp = Math.floor(Date.now() / 1000) + 8 * 3600;
  return `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url({
    sub: String(u.idUser), idUser: u.idUser, idTrabajador: u.idTrabajador, idSucursal: 1, prv: 1, exp,
  })}.firma-ficticia`;
}

class MockApi {
  constructor() {
    // Estado del "servidor": sobrevive a logout/login porque vive fuera del navegador.
    this.favoritos = { 9001: [101, 102, 103], 9002: [], 9003: [104, 105, 106], 9004: [] };
    this.tokens = {};          // token -> idUser
    this.inactivos = new Set(); // artículos con Estado <> 'A' (CP-028)
    // Regla de permiso del buscador GET articulos-venta, tomada del código del Back bajo prueba:
    //   'corregido' (Bug 13978 cerrado): PuntoDeVenta o CrearFactura o CrearBoleta
    //   'anterior': solo PuntoDeVenta
    this.permisoBuscador = process.env.E2E_PERMISO_BUSCADOR === 'anterior' ? 'anterior' : 'corregido';
    this.log = [];             // llamadas recibidas
    this.noMock = new Set();   // rutas respondidas por el comodín
  }

  userFrom(req) {
    const h = req.headers()['authorization'] || '';
    return this.tokens[h.replace('Bearer ', '')] ?? null;
  }

  listarFav(idUser) {
    // Purga al leer (decisión 1 del diseño): el desactivado sale de la lista guardada.
    this.favoritos[idUser] = (this.favoritos[idUser] || []).filter(id => !this.inactivos.has(id));
    return this.favoritos[idUser].map(id => {
      const a = ARTICULOS.find(x => x.idArticulo === id);
      return { idArticulo: id, descripcion: a.descripcion, sinPrecio: false, articulo: a };
    });
  }

  async attach(page) {
    await page.route(/\/api\//, route => this.handle(route));
  }

  async handle(route) {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/\/+$/, '');
    const m = req.method();
    this.log.push(`${m} ${path}${url.search}`);
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

    if (path.endsWith('/api/v1/auth/login') && m === 'POST') {
      const { userName } = JSON.parse(req.postData() || '{}');
      const u = USUARIOS[userName];
      if (!u) return json({ code: 'Auth.Invalido', description: 'Usuario o contraseña incorrectos.' }, 401);
      const token = fakeJwt(u);
      this.tokens[token] = u.idUser;
      return json({ token, refreshToken: `rt-${u.idUser}-${Date.now()}`, usuario: u.nombre, sessionDurationMinutes: 60,
        sufijo: 'demo', ruc: '20000000001', empresa: 'MINIMARKET DEMO S.A.C.', rolTrabajador: 'CAJERO' });
    }
    if (path.endsWith('/api/v1/auth/logout')) return route.fulfill({ status: 204 });
    if (path.endsWith('/api/v1/auth/permisos')) {
      const u = POR_ID[this.userFrom(req)];
      return json({ permisos: u ? u.permisos : [], roles: [{ rolId: 10, nombreRol: 'CAJERO' }], sucursales: [] });
    }
    if (path.endsWith('/api/v1/health/db')) return json({ status: 'ok' });

    // ── RF-VTA-12: favoritos ──
    const fav = path.match(/\/api\/v1\/ventas\/favoritos(?:\/(-?\d+))?$/);
    if (fav) {
      const idUser = this.userFrom(req);
      if (!idUser) return json({ code: 'Auth.NoAutorizado', description: 'No autorizado' }, 401);
      const lista = this.favoritos[idUser] ??= [];
      if (m === 'GET') return json(this.listarFav(idUser));
      if (m === 'POST') {
        const { idArticulo } = JSON.parse(req.postData() || '{}');
        if (lista.includes(idArticulo)) return route.fulfill({ status: 204 });
        if (lista.length >= MAX) return json({ type: 'https://tools.ietf.org/html/rfc9110#section-15.5.10', title: 'Conflict', status: 409, detail: MSG_MAX }, 409); // mismo formato que ToProblem() del backend
        lista.push(idArticulo);
        return route.fulfill({ status: 204 });
      }
      if (m === 'DELETE') {
        const id = Number(fav[1]);
        this.favoritos[idUser] = lista.filter(x => x !== id);
        return route.fulfill({ status: 204 });
      }
    }

    // ── Búsqueda de artículos (buscador de Nueva Venta) ──
    if (path.endsWith('/api/v1/articulos-venta') || path.endsWith('/catalogos/articulos-lista-precio')) {
      const u = POR_ID[this.userFrom(req)];
      const p = u ? u.permisos : [];
      const permitido = this.permisoBuscador === 'anterior' ? p.includes(8008) : [8008, 8100, 8101].some(x => p.includes(x));
      if (path.endsWith('/api/v1/articulos-venta') && !permitido) return route.fulfill({ status: 403 });
      const q = (url.searchParams.get('descripcion') || '').toLowerCase();
      const items = ARTICULOS.filter(a => !this.inactivos.has(a.idArticulo) && a.descripcion.toLowerCase().includes(q));
      return json({ items, total: items.length, page: 1, pageSize: 20 });
    }

    // ── Catálogos mínimos de Nueva Venta / Nuevo Pedido ──
    if (path.endsWith('/catalogos/tipos-moneda')) return json([{ idTipoMoneda: 1, descripcion: 'Soles', simbolo: 'S/' }]);
    if (path.endsWith('/documentos/tipos-documento')) return json([{ idTipoDocumento: 3, descripcion: 'BOLETA DE VENTA', abreviatura: 'BV' }]);
    if (path.endsWith('/catalogos/formas-pago')) return json([{ idFormaPago: 1, idFormaPagoRes: 1, descripcion: 'CONTADO' }]);
    if (path.endsWith('/catalogos/flags-afectacion')) return json([{ valor: 1, descripcion: 'Gravado' }]);
    if (path.endsWith('/catalogos/tipos-afecto-igv')) return json([{ idTipoAfectoIGV: 10, descripcion: 'Gravado - Operación Onerosa' }]);
    if (path.endsWith('/catalogos/tipo-cambio')) return json({ fecha: '2026-11-26', compra: 3.70, venta: 3.75 });
    if (path.endsWith('/catalogos/info-empresa')) return json({ empresa: 'MINIMARKET DEMO S.A.C.', ruc: '20000000001', sucursal: 'SUCURSAL DEMO' });
    if (/\/form-config\/\w+\/efectivo$/.test(path)) { const cod = path.split('/').at(-2); return json(FORM_CONFIG[cod] ?? { id: 0, codigo: cod, nombre: cod, campos: [] }); }
    if (path.endsWith('/api/v1/ventas') && m === 'GET') {
      return json({ items: [], total: 0, page: 1, pageSize: 20,
        summary: { totalRegistros: 0, totalImporte: 0, aceptadas: 0, pendientes: 0, rechazadas: 0, anuladas: 0 } });
    }
    if (path.endsWith('/api/v1/pedidos') && m === 'GET') {
      return json({ items: [], total: 0, page: 1, pageSize: 20,
        summary: { totalRegistros: 0, totalImporte: 0, activos: 0, atendidos: 0, anulados: 0 } });
    }

    // Comodín: lista vacía para GET; 204 para el resto. Se registra para el informe.
    this.noMock.add(`${m} ${path}`);
    if (m === 'GET') return json([]);
    return route.fulfill({ status: 204 });
  }
}

module.exports = { MockApi, ARTICULOS, MSG_MAX };
