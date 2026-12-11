# MenuTitle: 🔎 RST TypeInspector
# -*- coding: utf-8 -*-
# Version: 1.0
# Description: Exports the open font to a temporary folder and checks it in Reset Type Inspector (FontSpector + the Type Network profile), with no need to export or drag files by hand. The window and the results page are in English or Spanish. Works in Glyphs 3 and Glyphs 4.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

# Necesita la carpeta «TypeInspector» que viene al lado de este archivo: es la herramienta que hace los chequeos
# (una página web que corre en esta máquina; el motor de FontSpector se baja solo la primera vez).
# Qué hace: exporta a ~/Library/Caches/RSTTypeInspector/tandas/<fecha-hora>/, se asegura de que el servidor
# local del Inspector (servidor.py) esté corriendo y abre el navegador en ?tanda=<fecha-hora>; la página
# trae las fuentes de ahí y las revisa sola.

import json
import os
import shutil
import subprocess
import time
import traceback
import urllib.request

import vanilla
from AppKit import NSWorkspace
from Foundation import NSURL
from GlyphsApp import Glyphs, GSInstance, Message, OTF, TTF, VARIABLE, PLAIN, INSTANCETYPESINGLE, INSTANCETYPEVARIABLE

PREF = "com.resettype.TypeInspector."
CARPETA = "TypeInspector"  # la herramienta, al lado de este archivo
CACHE = os.path.expanduser("~/Library/Caches/RSTTypeInspector")
TANDAS = os.path.join(CACHE, "tandas")  # la misma carpeta que lee servidor.py
PUERTOS = range(8742, 8782)  # los que prueba servidor.py
FORMATOS = (
	# clave, formato de Glyphs, es variable, grupo en el Inspector
	("variable", VARIABLE, True, "Variables"),
	("otf", OTF, False, "Estáticas OTF"),
	("ttf", TTF, False, "Estáticas TTF"),
)
SIN_PROXY = urllib.request.build_opener(urllib.request.ProxyHandler({}))
# Los grupos viajan a la página con su nombre en castellano (ella los traduce); en esta ventana se muestran así en inglés
GRUPOS_EN = {"Variables": "Variable", "Estáticas OTF": "Static OTF", "Estáticas TTF": "Static TTF"}
IDIOMAS = (("en", "English"), ("es", "Español"))


# ------------------------------------------------------------------ idioma
def idioma():
	"""Inglés por defecto; el castellano se elige en la ventana y queda guardado."""
	return "es" if Glyphs.defaults[PREF + "idioma"] == "es" else "en"


def L(ingles, castellano):
	return castellano if idioma() == "es" else ingles


def grupo_visible(grupo):
	return grupo if idioma() == "es" else GRUPOS_EN.get(grupo, grupo)


def archivos_texto(n):
	return L("%d file%s", "%d archivo%s") % (n, "" if n == 1 else "s")


# ------------------------------------------------------------------ dónde está la herramienta
def es_inspector(carpeta):
	return os.path.isfile(os.path.join(carpeta, "servidor.py")) and os.path.isfile(os.path.join(carpeta, "index.html"))


def carpetas_de_scripts():
	"""La carpeta Scripts de Glyphs 3 y de Glyphs 4 y lo que tienen adentro, siguiendo enlaces y alias."""
	for app in ("Glyphs 3", "Glyphs 4"):
		scripts = os.path.expanduser("~/Library/Application Support/%s/Scripts" % app)
		if not os.path.isdir(scripts):
			continue
		yield scripts
		for nombre in sorted(os.listdir(scripts)):
			if nombre.startswith("."):
				continue
			try:
				url, _ = NSURL.URLByResolvingAliasFileAtURL_options_error_(NSURL.fileURLWithPath_(os.path.join(scripts, nombre)), 768, None)  # 768: sin diálogos ni montar discos
				if url is not None and os.path.isdir(str(url.path())):
					yield str(url.path())
			except Exception:
				continue


def carpeta_del_inspector():
	candidatas = []
	try:  # lo normal: la carpeta que viene al lado de este archivo
		candidatas.append(os.path.join(os.path.dirname(os.path.realpath(__file__)), CARPETA))
	except NameError:  # Glyphs 3 no define __file__ en los scripts del menú
		pass
	# Sin __file__: se busca en las carpetas de scripts (<carpeta>/TypeInspector o <carpeta>/Exports/TypeInspector)
	bases = list(carpetas_de_scripts())
	for base in bases:
		candidatas.append(os.path.join(base, CARPETA))
		try:
			candidatas += [os.path.join(base, sub, CARPETA) for sub in sorted(os.listdir(base)) if not sub.startswith(".")]
		except OSError:
			pass
	if Glyphs.defaults[PREF + "carpeta"]:  # la que se eligió a mano alguna vez
		candidatas.append(str(Glyphs.defaults[PREF + "carpeta"]))
	# Instalación anterior: la herramienta en «Tools/RST TypeInspector», al lado de la carpeta de scripts
	candidatas += [os.path.join(os.path.dirname(base), "Tools", "RST TypeInspector") for base in bases]
	for carpeta in candidatas:
		if es_inspector(carpeta):
			Glyphs.defaults[PREF + "carpeta"] = carpeta
			return carpeta
	from GlyphsApp import GetFolder
	elegida = GetFolder(message=L("The Inspector could not be found. Choose the “TypeInspector” folder (the one with servidor.py) that comes with this script.", "No encuentro el Inspector. Elegí la carpeta «TypeInspector» (la que tiene servidor.py), que viene junto con este script."), allowsMultipleSelection=False)
	if elegida and es_inspector(elegida):
		Glyphs.defaults[PREF + "carpeta"] = elegida
		return elegida
	return None


# ------------------------------------------------------------------ servidor local del Inspector
def servidor_activo(raiz):
	"""Puerto del servidor del Inspector (el de esta carpeta) si ya está corriendo; si no, None."""
	for puerto in PUERTOS:
		try:
			with SIN_PROXY.open("http://127.0.0.1:%d/api/tanda" % puerto, timeout=0.5) as r:
				datos = json.loads(r.read().decode("utf-8"))
			if datos.get("carpeta") == TANDAS and datos.get("raiz") == os.path.realpath(raiz):
				return puerto
		except Exception:
			continue
	return None


def arrancar_servidor(raiz):
	python = next((p for p in ("/opt/homebrew/bin/python3", "/usr/local/bin/python3", "/usr/bin/python3") if os.path.exists(p)), None)
	if not python:
		raise RuntimeError(L("python3 was not found to start the Inspector", "no encontré python3 para arrancar el Inspector"))
	os.makedirs(CACHE, exist_ok=True)
	registro = open(os.path.join(CACHE, "servidor.log"), "ab")
	# Entorno limpio: el de Glyphs trae variables de su propio Python
	entorno = {"PATH": "/usr/bin:/bin:/usr/sbin:/sbin", "HOME": os.path.expanduser("~"), "PYTHONIOENCODING": "utf-8"}
	subprocess.Popen(
		[python, os.path.join(raiz, "servidor.py"), "--desde-glyphs"],
		cwd=raiz, env=entorno, stdin=subprocess.DEVNULL, stdout=registro, stderr=registro, start_new_session=True,
	)


def esperar_servidor(raiz, segundos):
	limite = time.time() + segundos
	while time.time() < limite:
		puerto = servidor_activo(raiz)
		if puerto:
			return puerto
		time.sleep(0.4)
	return None


# ------------------------------------------------------------------ exportación
def instancias_para(font, variable):
	"""Las instancias activas del tipo pedido; si no hay ninguna, la que Glyphs arma por defecto al exportar."""
	tipo = INSTANCETYPEVARIABLE if variable else INSTANCETYPESINGLE
	lista = [i for i in font.instances if i.active and i.type == tipo]
	if not lista:
		instancia = GSInstance.alloc().initWithType_(tipo)
		instancia.font = font
		lista = [instancia]
	return lista


def fuentes_en(carpeta):
	return {n: (os.path.getmtime(os.path.join(carpeta, n)), os.path.getsize(os.path.join(carpeta, n)))
			for n in os.listdir(carpeta) if n.lower().endswith((".otf", ".ttf"))}


def exportar_instancia(instancia, formato, carpeta, autohint, overlap, nombres_finales):
	"""Exporta una instancia. Devuelve (archivos nuevos, error o None)."""
	antes = fuentes_en(carpeta)
	opciones = dict(format=formato, fontPath=carpeta, autoHint=autohint, removeOverlap=overlap,
					useSubroutines=True, useProductionNames=nombres_finales, containers=[PLAIN])
	try:
		try:
			resultado = instancia.generate(**opciones)
		except TypeError:  # versiones viejas de Glyphs 3: los mismos nombres con mayúscula inicial
			resultado = instancia.generate(**{k[0].upper() + k[1:]: v for k, v in opciones.items()})
	except Exception as e:
		resultado = "%s: %s" % (type(e).__name__, e)
	nuevos = sorted(n for n, v in fuentes_en(carpeta).items() if antes.get(n) != v)
	if nuevos:
		return nuevos, None
	# Sin error, Glyphs 3 devuelve True y Glyphs 4 devuelve None
	if resultado is None or resultado is True:
		return [], L("Glyphs left no file", "Glyphs no dejó ningún archivo")
	return [], " ".join(str(resultado).split())


def exportar(font, claves, carpeta, autohint, overlap, avisar=lambda texto: None):
	"""Exporta los formatos pedidos a la carpeta. Devuelve (archivos, errores) para tanda.json."""
	nombres_finales = not font.customParameters["Don't use Production Names"]
	trabajos = []
	for clave, formato, variable, grupo in FORMATOS:
		if clave in claves:
			trabajos += [(instancia, formato, variable, grupo) for instancia in instancias_para(font, variable)]
	archivos, errores = [], []
	for n, (instancia, formato, variable, grupo) in enumerate(trabajos):
		nombre = instancia.name or ("Variable" if variable else "Regular")
		avisar(L("Exporting %d of %d: %s (%s)…", "Exportando %d de %d: %s (%s)…") % (n + 1, len(trabajos), nombre, grupo_visible(grupo)))
		# En las variables Glyphs no quita superposiciones ni aplica hinting automático
		nuevos, error = exportar_instancia(instancia, formato, carpeta, autohint and not variable, overlap and not variable, nombres_finales)
		archivos = [a for a in archivos if a["nombre"] not in nuevos] + [{"nombre": x, "grupo": grupo} for x in nuevos]
		if error:
			errores.append({"instancia": nombre, "formato": grupo_visible(grupo), "error": error})
	return archivos, errores


def nueva_tanda():
	os.makedirs(TANDAS, exist_ok=True)
	viejas = sorted(d for d in os.listdir(TANDAS) if os.path.isdir(os.path.join(TANDAS, d)))
	for d in viejas[:-4]:  # quedan las últimas, por si hay pestañas abiertas con ellas
		shutil.rmtree(os.path.join(TANDAS, d), ignore_errors=True)
	ident = time.strftime("%Y%m%d-%H%M%S")
	carpeta = os.path.join(TANDAS, ident)
	os.makedirs(carpeta, exist_ok=True)
	return ident, carpeta


# ------------------------------------------------------------------ ventana
class TypeInspector(object):
	def __init__(self):
		self.w = vanilla.FloatingWindow((340, 268), "RST TypeInspector")
		self.w.fuente = vanilla.TextBox((15, 14, -110, 18), "")
		self.w.idioma = vanilla.PopUpButton((-100, 13, -15, 18), [nombre for _, nombre in IDIOMAS], sizeStyle="small", callback=self.cambiar_idioma)
		self.w.idioma.set([clave for clave, _ in IDIOMAS].index(idioma()))
		self.w.rotulo = vanilla.TextBox((15, 40, -15, 17), "", sizeStyle="small")
		self.w.variable = vanilla.CheckBox((15, 60, -15, 20), "", value=self.pref("variable", True))
		self.w.otf = vanilla.CheckBox((15, 82, -15, 20), "", value=self.pref("otf", False))
		self.w.ttf = vanilla.CheckBox((15, 104, -15, 20), "", value=self.pref("ttf", False))
		self.w.linea = vanilla.HorizontalLine((15, 134, -15, 1))
		self.w.rotulo2 = vanilla.TextBox((15, 144, -15, 17), "", sizeStyle="small")
		# Arrancan como están en el diálogo File > Export de Glyphs
		self.w.overlap = vanilla.CheckBox((15, 164, 150, 20), "Remove Overlap", value=self.pref("overlap", self.de_glyphs("OTFExportRemoveOverlap", True)))
		self.w.autohint = vanilla.CheckBox((170, 164, -15, 20), "Autohint", value=self.pref("autohint", self.de_glyphs("OTFExportAutohint", False)))
		self.w.estado = vanilla.TextBox((15, 196, -15, 30), "", sizeStyle="small")
		self.w.boton = vanilla.Button((-175, -34, -15, 20), "", callback=self.correr)
		self.w.setDefaultButton(self.w.boton)
		self.w.bind("became key", self.refrescar)
		self.refrescar()
		self.w.open()

	def pref(self, clave, por_defecto):
		valor = Glyphs.defaults[PREF + clave]
		return por_defecto if valor is None else bool(valor)

	def de_glyphs(self, clave, por_defecto):
		valor = Glyphs.defaults[clave]
		return por_defecto if valor is None else bool(valor)

	def cambiar_idioma(self, sender):
		Glyphs.defaults[PREF + "idioma"] = IDIOMAS[sender.get()][0]
		self.w.estado.set("")
		self.refrescar()

	def refrescar(self, sender=None):
		"""Textos de la ventana en el idioma elegido, nombre de la fuente que está al frente y cuántos archivos saldrían de cada formato."""
		self.w.rotulo.set(L("Export and check:", "Exportar y revisar:"))
		self.w.rotulo2.set(L("In the static fonts:", "En las estáticas:"))
		self.w.boton.setTitle(L("Export and check", "Exportar y revisar"))
		font = Glyphs.font
		if not font:
			self.w.fuente.set(L("No font is open", "No hay ninguna fuente abierta"))
			variables = estaticas = None
		else:
			self.w.fuente.set(font.familyName or L("Untitled", "Sin nombre"))
			variables = len(instancias_para(font, True))
			estaticas = len(instancias_para(font, False))
		cuantos = lambda n: "" if n is None else "  ·  " + archivos_texto(n)
		self.w.variable.setTitle("Variable (.ttf)" + cuantos(variables))
		self.w.otf.setTitle(L("Static OTF (.otf)", "Estáticas OTF (.otf)") + cuantos(estaticas))
		self.w.ttf.setTitle(L("Static TTF (.ttf)", "Estáticas TTF (.ttf)") + cuantos(estaticas))

	def avisar(self, texto):
		self.w.estado.set(texto)
		# El script corre en el hilo de la interfaz: hay que forzar el redibujo para que el texto se vea
		try:
			self.w.getNSWindow().displayIfNeeded()
			from Quartz import CATransaction
			CATransaction.flush()
		except Exception:
			pass

	def correr(self, sender):
		font = Glyphs.font
		if not font:
			return self.avisar(L("Open a font first.", "Abrí una fuente primero."))
		claves = [clave for clave, _, _, _ in FORMATOS if getattr(self.w, clave).get()]
		if not claves:
			return self.avisar(L("Tick at least one format.", "Marcá al menos un formato."))
		for clave in ("variable", "otf", "ttf", "overlap", "autohint"):
			Glyphs.defaults[PREF + clave] = bool(getattr(self.w, clave).get())
		raiz = carpeta_del_inspector()
		if not raiz:
			return self.avisar(L("The Inspector folder (the one with servidor.py) could not be found.", "No encuentro la carpeta del Inspector (la que tiene servidor.py)."))
		self.w.boton.enable(False)
		try:
			# El servidor arranca mientras se exporta (al arrancar busca si hay motor nuevo)
			puerto = servidor_activo(raiz)
			if puerto is None:
				arrancar_servidor(raiz)
			ident, carpeta = nueva_tanda()
			archivos, errores = exportar(font, claves, carpeta, bool(self.w.autohint.get()), bool(self.w.overlap.get()), self.avisar)
			for e in errores:
				print(L("RST TypeInspector · %(instancia)s (%(formato)s) was not exported: %(error)s", "RST TypeInspector · no se exportó %(instancia)s (%(formato)s): %(error)s") % e)
			if not archivos:
				shutil.rmtree(carpeta, ignore_errors=True)
				self.avisar(L("Glyphs exported nothing.", "Glyphs no exportó nada."))
				Message(title="RST TypeInspector", message=L("Glyphs could not export:", "Glyphs no pudo exportar:") + "\n\n" + "\n".join("%(instancia)s (%(formato)s): %(error)s" % e for e in errores))
				return
			tanda = {
				"id": ident,
				"origen": os.path.basename(font.filepath) if font.filepath else (font.familyName or ""),
				"glyphs": "g4" if Glyphs.versionNumber >= 4 else "g3",
				"fecha": time.strftime("%Y-%m-%dT%H:%M:%S"),
				"archivos": archivos,
				"errores": errores,
			}
			with open(os.path.join(carpeta, "tanda.json"), "w", encoding="utf-8") as f:
				json.dump(tanda, f, ensure_ascii=False, indent=1)
			if puerto is None:
				self.avisar(L("Starting the Inspector… (the first time it downloads the FontSpector engine)", "Arrancando el Inspector… (la primera vez baja el motor de FontSpector)"))
				puerto = esperar_servidor(raiz, 120)
			if puerto is None:
				self.avisar(L("The Inspector did not start. See %s", "El Inspector no arrancó. Mirá %s") % os.path.join(CACHE, "servidor.log").replace(os.path.expanduser("~"), "~"))
				return
			NSWorkspace.sharedWorkspace().openURL_(NSURL.URLWithString_("http://127.0.0.1:%d/?tanda=%s&lang=%s" % (puerto, ident, idioma())))
			resumen = L("Done: %s in the Inspector.", "Listo: %s en el Inspector.") % archivos_texto(len(archivos))
			if errores:
				resumen += L(" %d could not be exported (details on the page and in the Macro Panel).", " No se exportaron %d (detalle en la página y en Macro Panel).") % len(errores)
			self.avisar(resumen)
		except Exception as e:
			print(traceback.format_exc())
			self.avisar(L("Error: %s (details in the Macro Panel)", "Error: %s (detalle en Macro Panel)") % e)
		finally:
			self.w.boton.enable(True)


TypeInspector()
