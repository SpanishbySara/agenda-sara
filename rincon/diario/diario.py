#!/usr/bin/env python3
"""Diario de clases de Mi rincón de profe, cifrado.

El repositorio es público, así que las anotaciones se guardan cifradas
(AES-GCM) en un archivo por mes: rincon/diario/AAAA-MM.json. La clave no está
aquí: la tiene Sara en Mi rincón de profe (se guarda en su Firebase) y la tarea
nocturna de Claude. meses.json solo lista los meses que tienen anotaciones.

Uso:
  python3 diario.py guardar --clave CLAVE entrada.json [otra.json ...]
  python3 diario.py leer    --clave CLAVE [--alumno TEXTO] [--ultimas N]
  python3 diario.py nueva-clave
La clave también se puede pasar con la variable DIARIO_CLAVE.
"""
import argparse, base64, json, os, re, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

DIR = os.path.dirname(os.path.abspath(__file__))
MESES = os.path.join(DIR, "meses.json")
b64e = lambda b: base64.b64encode(b).decode()
b64d = lambda s: base64.b64decode(s)

def clave(txt):
    k = b64d((txt or os.environ.get("DIARIO_CLAVE") or "").strip())
    if len(k) != 32: sys.exit("La clave tiene que ser de 32 bytes en base64.")
    return k

def ruta(mes): return os.path.join(DIR, mes + ".json")

def meses():
    try: return json.load(open(MESES, encoding="utf8"))
    except FileNotFoundError: return []

def cargar(mes, k):
    if not os.path.exists(ruta(mes)): return []
    env = json.load(open(ruta(mes), encoding="utf8"))
    return json.loads(AESGCM(k).decrypt(b64d(env["iv"]), b64d(env["ct"]), None))["entradas"]

def escribir(mes, entradas, k):
    iv = os.urandom(12)
    ct = AESGCM(k).encrypt(iv, json.dumps({"entradas": entradas}, ensure_ascii=False).encode(), None)
    json.dump({"v": 1, "iv": b64e(iv), "ct": b64e(ct)}, open(ruta(mes), "w", encoding="utf8"))

def slug(t): return re.sub(r"[^a-z0-9-]+", "-", t.lower()).strip("-") or "alumno"

def guardar(args):
    k = clave(args.clave); ms = set(meses())
    for f in args.archivos:
        e = json.load(open(f, encoding="utf8"))
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(e.get("fecha", ""))): sys.exit(f"{f}: falta «fecha» (AAAA-MM-DD).")
        if not e.get("alumno"): sys.exit(f"{f}: falta «alumno».")
        e.setdefault("id", e["fecha"] + "_" + slug(e.get("usuarioZoom") or e["alumno"]))
        mes = e["fecha"][:7]
        lista = [x for x in cargar(mes, k) if x.get("id") != e["id"]] + [e]
        lista.sort(key=lambda x: (x.get("fecha", ""), x.get("hora", "")))
        escribir(mes, lista, k); ms.add(mes)
        print("Guardada:", e["id"])
    json.dump(sorted(ms), open(MESES, "w", encoding="utf8"))

def leer(args):
    k = clave(args.clave); out = []
    for mes in meses(): out += cargar(mes, k)
    if args.alumno: out = [e for e in out if args.alumno.lower() in (e.get("alumno", "") + " " + e.get("usuarioZoom", "")).lower()]
    out.sort(key=lambda x: (x.get("fecha", ""), x.get("hora", "")), reverse=True)
    print(json.dumps(out[: args.ultimas], ensure_ascii=False, indent=1))

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sp = p.add_subparsers(dest="cmd", required=True)
g = sp.add_parser("guardar"); g.add_argument("--clave"); g.add_argument("archivos", nargs="+"); g.set_defaults(fn=guardar)
l = sp.add_parser("leer"); l.add_argument("--clave"); l.add_argument("--alumno"); l.add_argument("--ultimas", type=int, default=5); l.set_defaults(fn=leer)
n = sp.add_parser("nueva-clave"); n.set_defaults(fn=lambda a: print(b64e(os.urandom(32))))
a = p.parse_args(); a.fn(a)
