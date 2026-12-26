#!/usr/bin/env bash
# Tous les rendus, en parallele, puis l'assemblage.   art/tout.sh <dossier de sortie>     (python3 : skia-python, numpy, scipy, pillow)
set -e; mkdir -p "$1"; O=$(cd "$1" && pwd); cd "$(dirname "$0")"
printf '%s\n' "pantins.py $O orda kesh tam" "pantins.py $O brum ilve dovan" "pantins.py $O lio maoue nahe" "decors.py $O marche conseil" "decors.py $O foyer rite chant" "decors.py $O camp hameau titre" "decors.py $O pont nuit" "objets.py $O" | xargs -P "$(nproc)" -L 1 python3
python3 pack.py "$O" ../game
