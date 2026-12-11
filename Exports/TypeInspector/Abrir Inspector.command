#!/bin/zsh
# Doble clic para abrir el Inspector en el navegador.
cd "${0:A:h}"
exec /usr/bin/env python3 servidor.py
