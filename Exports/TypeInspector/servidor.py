#!/usr/bin/env python3
"""Sirve el Inspector en http://127.0.0.1 (solo esta máquina) y lo abre en el navegador.

Al arrancar busca si hay una versión nueva del motor oficial de FontSpector
(https://fonttools.github.io/fontspector/) y, si la hay, la baja a motor/ y guarda
la anterior en motor-anterior/. Si no hay internet, sigue con el motor que ya tiene.

Opciones:
  --sin-navegador     no abre el navegador
  --sin-actualizar    no busca versión nueva del motor
  --solo-actualizar   busca/baja la versión nueva y sale
  --revertir          vuelve a la versión anterior del motor y sale
  --desde-glyphs      lo arranca el script de Glyphs: sin ventana, se apaga solo tras 12 h sin uso
"""
import datetime
import hashlib
import http.server
import json
import os
import re
import shutil
import socket
import sys
import threading
import time
import urllib.parse
import urllib.request
import webbrowser

RAIZ = os.path.dirname(os.path.abspath(__file__))
MOTOR = os.path.join(RAIZ, "motor")
ANTERIOR = os.path.join(RAIZ, "motor-anterior")
NUEVO = os.path.join(RAIZ, "motor-nuevo")
RECHAZADOS = os.path.join(RAIZ, "motor-rechazados.txt")
ACEPTADOS = os.path.join(RAIZ, "aceptados.json")  # problemas aceptados por familia, con nota
# Fuentes exportadas por el script de Glyphs (GlyphsScripts/Exports/RST TypeInspector.py): una carpeta por exportación
TANDAS = os.path.expanduser("~/Library/Caches/RSTTypeInspector/tandas")
SITIO = "https://fonttools.github.io/fontspector"
LICENCIA = "https://raw.githubusercontent.com/fonttools/fontspector/main/LICENSE"

estado = {"actualizado": False, "error": None, "ultimo_chequeo": None, "ultimo_pedido": time.monotonic()}


# ------------------------------------------------------------------ motor: versión y actualización
def leer_origen(carpeta=MOTOR):
    info = {}
    try:
        with open(os.path.join(carpeta, "ORIGEN.txt"), encoding="utf-8") as f:
            for linea in f:
                if ":" in linea:
                    k, v = linea.split(":", 1)
                    info[k.strip().lower()] = v.strip()
    except FileNotFoundError:
        pass
    return info


def bajar(url, timeout):
    req = urllib.request.Request(url, headers={"User-Agent": "Inspector-local"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def rechazados():
    try:
        with open(RECHAZADOS, encoding="utf-8") as f:
            return {l.strip() for l in f if l.strip()}
    except FileNotFoundError:
        return set()


def actualizar_motor(forzar=False):
    """Devuelve True si bajó una versión nueva."""
    estado["ultimo_chequeo"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    html = bajar(f"{SITIO}/", 8).decode("utf-8", "replace")
    m = re.search(r"/fontspector/assets/index-[A-Za-z0-9_-]+\.js", html)
    if not m:
        raise RuntimeError("no encontré el bundle principal en el sitio oficial")
    index_js = bajar(f"https://fonttools.github.io{m.group(0)}", 15).decode("utf-8", "replace")
    m = re.search(r"assets/webworker-[A-Za-z0-9_-]+\.js", index_js)
    if not m:
        raise RuntimeError("no encontré el worker en el sitio oficial")
    worker_nombre = m.group(0).split("/")[-1]
    actual = leer_origen().get("worker")
    if not forzar and actual == worker_nombre:
        return False
    if worker_nombre in rechazados():
        estado["error"] = f"la versión {worker_nombre} se rechazó antes (no arrancaba); sigo con la actual"
        return False

    print(f"→ Hay un motor nuevo ({worker_nombre}). Bajándolo…", flush=True)
    worker = bajar(f"{SITIO}/{m.group(0)}", 15).decode("utf-8")
    m = re.search(r"/fontspector/assets/fontspector_web_bg-[A-Za-z0-9_-]+\.wasm", worker)
    if not m:
        raise RuntimeError("no encontré el .wasm dentro del worker")
    wasm_abs = m.group(0)
    wasm = bajar(f"https://fonttools.github.io{wasm_abs}", 180)
    if wasm[:4] != b"\x00asm":
        raise RuntimeError("el .wasm descargado no es válido")
    worker = worker.replace(wasm_abs, "./fontspector_web_bg.wasm")  # único cambio al worker oficial
    if "./fontspector_web_bg.wasm" not in worker:
        raise RuntimeError("no pude ajustar la ruta del .wasm")

    shutil.rmtree(NUEVO, ignore_errors=True)
    os.makedirs(NUEVO)
    with open(os.path.join(NUEVO, "webworker.js"), "w", encoding="utf-8") as f:
        f.write(worker)
    with open(os.path.join(NUEVO, "fontspector_web_bg.wasm"), "wb") as f:
        f.write(wasm)
    try:
        with open(os.path.join(NUEVO, "LICENSE-fontspector.txt"), "wb") as f:
            f.write(bajar(LICENCIA, 10))
    except Exception:
        if os.path.exists(os.path.join(MOTOR, "LICENSE-fontspector.txt")):
            shutil.copy(os.path.join(MOTOR, "LICENSE-fontspector.txt"), NUEVO)
    with open(os.path.join(NUEVO, "ORIGEN.txt"), "w", encoding="utf-8") as f:
        f.write("Motor: FontSpector web (oficial, sin modificar salvo la ruta del .wasm)\n")
        f.write(f"Origen: {SITIO}/\n")
        f.write(f"Worker: {worker_nombre}\n")
        f.write(f"Wasm: {wasm_abs.split('/')[-1]}\n")
        f.write(f"Bajado: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}\n")
        f.write(f"SHA-256 wasm: {hashlib.sha256(wasm).hexdigest()}\n")

    # Cambio: motor → motor-anterior, motor-nuevo → motor
    shutil.rmtree(ANTERIOR, ignore_errors=True)
    if os.path.isdir(MOTOR):
        os.rename(MOTOR, ANTERIOR)
    os.rename(NUEVO, MOTOR)
    estado["actualizado"] = True
    print(f"✓ Motor actualizado a {worker_nombre} (el anterior quedó en motor-anterior/)", flush=True)
    return True


def revertir_motor():
    if not os.path.isdir(ANTERIOR):
        raise RuntimeError("no hay una versión anterior guardada")
    malo = leer_origen().get("worker")
    if malo:
        with open(RECHAZADOS, "a", encoding="utf-8") as f:
            f.write(malo + "\n")
    descartado = os.path.join(RAIZ, "motor-descartado")
    shutil.rmtree(descartado, ignore_errors=True)
    os.rename(MOTOR, descartado)
    os.rename(ANTERIOR, MOTOR)
    shutil.rmtree(descartado, ignore_errors=True)
    estado["actualizado"] = False
    return leer_origen().get("worker")


def info_motor():
    o = leer_origen()
    anterior = leer_origen(ANTERIOR).get("worker") if os.path.isdir(ANTERIOR) else None
    return {
        "worker": o.get("worker"), "wasm": o.get("wasm"), "bajado": o.get("bajado"),
        "actualizado": estado["actualizado"], "ultimo_chequeo": estado["ultimo_chequeo"],
        "error": estado["error"], "anterior": anterior,
    }


# ------------------------------------------------------------------ tandas exportadas desde Glyphs
def leer_tanda(ident):
    """Devuelve (carpeta, datos) de una exportación, o (None, None) si no existe."""
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", ident):
        return None, None
    carpeta = os.path.join(TANDAS, ident)
    try:
        with open(os.path.join(carpeta, "tanda.json"), encoding="utf-8") as f:
            datos = json.load(f)
    except (OSError, ValueError):
        return None, None
    return carpeta, datos


def archivo_de_tanda(ident, nombre):
    """Ruta de una fuente de la tanda; solo .otf/.ttf que estén sueltos dentro de su carpeta."""
    carpeta, datos = leer_tanda(ident)
    if not carpeta or "/" in nombre or nombre.startswith(".") or not re.search(r"\.(otf|ttf)$", nombre, re.I):
        return None
    ruta = os.path.join(carpeta, nombre)
    return ruta if os.path.isfile(ruta) and not os.path.islink(ruta) else None


# ------------------------------------------------------------------ servidor
class Manejador(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".md": "text/markdown; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        estado["ultimo_pedido"] = time.monotonic()
        # Sin caché: al actualizar el motor o la guía se ve el cambio enseguida.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def responder(self, codigo, cuerpo, tipo="application/json; charset=utf-8"):
        datos = cuerpo.encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/motor":
            return self.responder(200, json.dumps(info_motor()))
        if self.path.split("?")[0] == "/api/aceptados":
            try:
                with open(ACEPTADOS, encoding="utf-8") as f:
                    return self.responder(200, f.read())
            except FileNotFoundError:
                return self.responder(200, "{}")
        partes = [urllib.parse.unquote(p) for p in self.path.split("?")[0].split("/")[1:]]
        if partes[:2] == ["api", "tanda"]:
            if len(partes) == 2:  # para que el script de Glyphs reconozca a este servidor
                return self.responder(200, json.dumps({"carpeta": TANDAS, "raiz": os.path.realpath(RAIZ)}))
            if len(partes) == 3:
                _, datos = leer_tanda(partes[2])
                if datos is None:
                    return self.responder(404, "esa exportación ya no está", "text/plain; charset=utf-8")
                return self.responder(200, json.dumps(datos, ensure_ascii=False))
            ruta = archivo_de_tanda(partes[2], partes[3]) if len(partes) == 4 else None
            if not ruta:
                return self.responder(404, "no existe", "text/plain; charset=utf-8")
            with open(ruta, "rb") as f:
                datos = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(len(datos)))
            self.end_headers()
            self.wfile.write(datos)
            return
        return super().do_GET()

    def origen_valido(self):
        # Solo se aceptan cambios pedidos por la propia página (mismo origen)
        origen = self.headers.get("Origin", "")
        return not origen or re.match(r"^http://(127\.0\.0\.1|localhost):\d+$", origen)

    def do_PUT(self):
        if not self.origen_valido():
            return self.responder(403, "origen no permitido", "text/plain; charset=utf-8")
        if self.path != "/api/aceptados":
            return self.responder(404, "no existe", "text/plain; charset=utf-8")
        largo = int(self.headers.get("Content-Length") or 0)
        if largo > 5_000_000:
            return self.responder(413, "demasiado grande", "text/plain; charset=utf-8")
        try:
            datos = json.loads(self.rfile.read(largo).decode("utf-8"))
            if not isinstance(datos, dict):
                raise ValueError("se esperaba un objeto")
        except Exception as e:
            return self.responder(400, f"JSON inválido: {e}", "text/plain; charset=utf-8")
        temporal = ACEPTADOS + ".tmp"
        with open(temporal, "w", encoding="utf-8") as f:
            json.dump(datos, f, ensure_ascii=False, indent=1, sort_keys=True)
        os.replace(temporal, ACEPTADOS)  # escritura atómica
        return self.responder(200, "{}")

    def do_POST(self):
        if not self.origen_valido():
            return self.responder(403, "origen no permitido", "text/plain; charset=utf-8")
        if self.path == "/api/motor/revertir":
            try:
                w = revertir_motor()
                print(f"↩ Motor revertido a {w}", flush=True)
                return self.responder(200, json.dumps({"worker": w}))
            except Exception as e:
                return self.responder(409, str(e), "text/plain; charset=utf-8")
        return self.responder(404, "no existe", "text/plain; charset=utf-8")

    def log_message(self, *args):
        pass


def puerto_libre(preferido=8742):
    for p in [preferido] + list(range(preferido + 1, preferido + 40)):
        with socket.socket() as s:
            try:
                s.bind(("127.0.0.1", p))
                return p
            except OSError:
                continue
    return 0


def main():
    if "--revertir" in sys.argv:
        print(f"Motor revertido a {revertir_motor()}")
        return
    if "--sin-actualizar" not in sys.argv:
        print("Buscando versión nueva del motor…", flush=True)
        try:
            if not actualizar_motor(forzar="--forzar" in sys.argv):
                print(f"El motor está al día ({leer_origen().get('worker')}).", flush=True)
        except Exception as e:
            estado["error"] = f"no se pudo buscar actualización ({e})"
            print(f"No se pudo buscar actualización ({e}). Sigo con el motor actual.", flush=True)
    if "--solo-actualizar" in sys.argv:
        return

    puerto = puerto_libre()
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", puerto), Manejador)
    url = f"http://127.0.0.1:{servidor.server_address[1]}/"
    print(f"Inspector corriendo en {url}", flush=True)
    if "--desde-glyphs" in sys.argv:
        # Arrancado por el script de Glyphs, sin ventana donde cerrarlo: se apaga solo si nadie lo usa.
        def vigilar():
            while time.monotonic() - estado["ultimo_pedido"] < 12 * 3600:
                time.sleep(300)
            print("12 horas sin uso: me apago.", flush=True)
            servidor.shutdown()
        threading.Thread(target=vigilar, daemon=True).start()
    else:
        print("Cerrá esta ventana (o Ctrl+C) para apagarlo.", flush=True)
    if "--sin-navegador" not in sys.argv and "--desde-glyphs" not in sys.argv:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
