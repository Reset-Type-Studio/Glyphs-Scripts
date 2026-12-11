#!/bin/zsh
# Busca y baja la última versión del motor oficial de FontSpector (lo mismo que hace
# "Abrir Inspector.command" cada vez que arranca). La versión anterior queda en motor-anterior/.
#   ./actualizar-motor.sh            buscar y bajar si hay versión nueva
#   ./actualizar-motor.sh --forzar   bajar aunque sea la misma versión
#   ./actualizar-motor.sh --revertir volver a la versión anterior
cd "${0:A:h}"
if [[ "$1" == "--revertir" ]]; then exec python3 servidor.py --revertir; fi
exec python3 servidor.py --solo-actualizar "$@"
