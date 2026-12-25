#!/usr/bin/env bash
# Tous les rendus, en parallele. art/tout.sh <blender> <sortie> [filtre]
set -e; B=$1; O=$2; mkdir -p "$O"; cd "$(dirname "$0")"
"$B" -b -P render.py -- - liste 2>/dev/null | sed -n 's/^NOMS //p' | tr ' ' '\n' | grep -E "${3:-.}" | xargs -P "$(nproc)" -n "${N:-4}" "$B" -b -t 1 -P render.py -- "$O" 2>&1 | grep -E "FAIT|Error"
