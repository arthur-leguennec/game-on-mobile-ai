#!/usr/bin/env bash
# Rend tous les modeles en parallele. art/all.sh <blender> <dossier> [noms...]
set -e; B=$1; D=$2; shift 2; mkdir -p "$D"; HERE="$(dirname "$0")"
L=("$@"); [ ${#L[@]} -gt 0 ] || L=(mais{0,1,2}_{a,b} imm0_{a,b} imm0r_{a,b} atel_{a,b} atelr_{a,b} imm1_{a,b} hang_{a,b} tour{0,1}_{a,b} cuve_{a,b} cuve2_{a,b} coeur_{a,b} centrale_{a,b} car_{a,b} mere{0..4} ronce{0..2} saule{0..2} champi{0..2} arbre{0..2} corb{0,1} fleurs{0..2} doz{0..3} buc{0..3} tou{0..3} gens{0..3} sang{0..7}{0,1} cerf{0..7}{0,1} drone ep{0..3} ruine{0..2} mort banc fontaine citerne loco wagon pont signal herbe)
printf '%s\n' "${L[@]}" | xargs -P "$(nproc)" -n 5 "$B" -b -P "$HERE/render.py" -- "$D" > "$D/log.txt" 2>&1
grep -A8 ECHEC "$D/log.txt" || echo "rendus : ${#L[@]}"
