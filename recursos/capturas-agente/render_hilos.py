# Renderiza el contenido REAL de los hilos del agente (leído por la API de Azure DevOps) como tarjetas HTML estilo PR.
import json, re, sys, html, markdown, pathlib
sp = pathlib.Path(sys.argv[1])
CSS = """
body{margin:0;background:#1e1e1e;font:13px/1.5 'Segoe UI',sans-serif;color:#d6d6d6}
.pr{width:1100px;padding:18px 22px}
.cab{font-size:17px;color:#fff;font-weight:600}
.meta{margin:6px 0 14px;color:#a6a6a6;font-size:12px}
.badge{display:inline-block;padding:1px 8px;border-radius:10px;font-size:11px;font-weight:600;margin-right:6px}
.active{background:#0078d4;color:#fff}.completed{background:#107c10;color:#fff}
.hilo{background:#252526;border:1px solid #3c3c3c;border-radius:6px;padding:14px 18px}
.autor{color:#a6a6a6;font-size:12px;margin-bottom:8px}.autor b{color:#fff}
h3{margin:4px 0 10px;font-size:16px;color:#fff}h4{color:#fff;margin:14px 0 6px;font-size:14px}
table{border-collapse:collapse;margin:8px 0;width:100%;font-size:12px}
th,td{border:1px solid #3c3c3c;padding:4px 7px;vertical-align:top;text-align:left}th{background:#2d2d30;color:#fff}
code{background:#333;padding:0 4px;border-radius:3px;font-size:11.5px;color:#ce9178}
a{color:#3794ff}ul{margin:4px 0;padding-left:20px}p{margin:6px 0}
blockquote{border-left:3px solid #555;margin:8px 0;padding:2px 10px;color:#bbb}
td:first-child{white-space:nowrap}td code{word-break:break-all}td{max-width:520px}
sub{color:#8a8a8a}.pie{margin-top:8px;color:#8a8a8a;font-size:11px}
"""
for f in sorted(sp.glob('hilo-*.json')):
    d = json.loads(f.read_text(encoding='utf-8-sig'))
    md = d['contenido']
    md = re.sub(r'<!--.*?-->', '', md)
    # las capturas adjuntas requieren sesión: se reemplazan por una nota
    md = re.sub(r'<details>.*?</details>', '<p><i>▸ Capturas (tarjetas de evidencia): 9 imágenes adjuntas al PR</i></p>', md, flags=re.S)
    md = re.sub(r'(\n\*\*[^\n]+\*\*)\n- ', r'\1\n\n- ', md)  # lista tras un rótulo en negrita (como la muestra Azure DevOps)
    cuerpo = markdown.markdown(md, extensions=['tables'])
    est = d['estado']
    page = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="pr" id="pr">
<div class="cab">{html.escape(d['titulo'])}</div>
<div class="meta"><span class="badge {est}">{'Activo' if est=='active' else 'Completado'}</span>PR {d['pr']} · {html.escape(d['origen'].replace('refs/heads/',''))} → {html.escape(d['destino'].replace('refs/heads/',''))}</div>
<div class="hilo"><div class="autor"><b>{html.escape(d['autor'])}</b> (cuenta que usa el agente) · hilo {d['hilo']}</div>{cuerpo}</div>
<div class="pie">Contenido real del hilo {d['hilo']} del PR {d['pr']} en Azure DevOps, leído por la API el 29/12/2026 y renderizado para la presentación.</div>
</div></body></html>"""
    (sp / f"hilo-{d['hilo']}.html").write_text(page, encoding='utf-8')
    print('ok', d['hilo'])
