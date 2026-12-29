const B='https://localhost:7066/api/v1';
const l=await (await fetch(`${B}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userName:process.env.E2E_USER,password:process.env.E2E_PASS})})).json();
const t=l.token??l.Token; const H={Authorization:`Bearer ${t}`,'Content-Type':'application/json'};
const ms=async(f)=>{const s=performance.now(); const r=await f(); return [Math.round(performance.now()-s), r];};
const lim=async()=>{const x=await (await fetch(`${B}/ventas/favoritos`,{headers:H})).json(); for(const f of x) await fetch(`${B}/ventas/favoritos/${f.idArticulo}`,{method:'DELETE',headers:H});};
await lim();
const [tb]=await ms(()=>fetch(`${B}/articulos-venta?descripcion=ac&pageSize=20`,{headers:H}).then(r=>r.json()));
console.log('buscador (descripcion=ac, 20): ', tb, 'ms');
const [t0]=await ms(()=>fetch(`${B}/ventas/favoritos`,{headers:H}).then(r=>r.json()));
console.log('GET favoritos con 0 favoritos:', t0, 'ms');
const items=(await (await fetch(`${B}/articulos-venta?descripcion=a&pageSize=50`,{headers:H})).json()).items.map(i=>i.idArticulo).slice(0,5);
const [tp]=await ms(()=>fetch(`${B}/ventas/favoritos`,{method:'POST',headers:H,body:JSON.stringify({idArticulo:items[0]})}));
console.log('POST favorito:', tp, 'ms');
for (const i of items.slice(1)) await fetch(`${B}/ventas/favoritos`,{method:'POST',headers:H,body:JSON.stringify({idArticulo:i})});
for (let k=0;k<3;k++){ const [tg,r]=await ms(()=>fetch(`${B}/ventas/favoritos`,{headers:H}).then(r=>r.json())); console.log(`GET favoritos con ${r.length} favoritos:`, tg, 'ms'); }
await lim();
