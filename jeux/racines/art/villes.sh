#!/usr/bin/env bash
# Rend les quartiers. art/villes.sh <blender> <dossier des plans> <echelle> <echantillons> <nom_etat ...>, deux a la fois
B=$1; D=$2; S=$3; N=$4; shift 4; H="$(cd "$(dirname "$0")" && pwd)"
printf '%s\n' "$@" | xargs -P ${PARA:-2} -I{} bash -c 'n={}; "'"$B"'" -b -P "'"$H"'/ville.py" -- "'"$D"'/${n%_*}.json" "'"$D"'/$n.png" ${n#*_} '"$S $N"' > "'"$D"'/$n.log" 2>&1; grep -m2 -E "Error|line " "'"$D"'/$n.log"; true'
