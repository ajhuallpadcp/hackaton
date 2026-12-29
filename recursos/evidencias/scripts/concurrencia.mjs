const B='https://localhost:7066/api/v1';
const l=await (await fetch(`${B}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userName:process.env.E2E_USER,password:process.env.E2E_PASS})})).json();
const t=l.token??l.Token; const H={Authorization:`Bearer ${t}`,'Content-Type':'application/json'};
const lim=async()=>{const x=await (await fetch(`${B}/ventas/favoritos`,{headers:H})).json(); for(const f of x) await fetch(`${B}/ventas/favoritos/${f.idArticulo}`,{method:'DELETE',headers:H}); return x.length;};
await lim();
const items=(await (await fetch(`${B}/articulos-venta?descripcion=a&pageSize=50`,{headers:H})).json()).items.map(i=>i.idArticulo).slice(0,10);
const res=await Promise.all(items.map(id=>fetch(`${B}/ventas/favoritos`,{method:'POST',headers:H,body:JSON.stringify({idArticulo:id})})));
const st=res.map(r=>r.status); const count=s=>st.filter(x=>x===s).length;
const final=await (await fetch(`${B}/ventas/favoritos`,{headers:H})).json();
console.log(`CP-015  10 altas simultáneas -> 204: ${count(204)}, 409: ${count(409)}, otros: ${st.length-count(204)-count(409)}; favoritos finales: ${final.length}`);
console.log(final.length===5 && count(204)===5 && count(409)===5 ? 'PASS  nunca se supera el máximo de 5' : 'FAIL');
// misma pieza repetida en paralelo: sin duplicados
await lim();
const dup=await Promise.all([1,2,3,4,5].map(()=>fetch(`${B}/ventas/favoritos`,{method:'POST',headers:H,body:JSON.stringify({idArticulo:items[0]})})));
const f2=await (await fetch(`${B}/ventas/favoritos`,{headers:H})).json();
console.log(`mismo artículo 5 veces en paralelo -> estados ${dup.map(r=>r.status).join(',')}; favoritos: ${f2.length}`, f2.length===1?'PASS':'FAIL');
await lim(); console.log('limpieza ok');
