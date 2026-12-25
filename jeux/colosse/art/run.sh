#!/usr/bin/env bash
# Rend toutes les pieces d'un ou plusieurs geants, en parallele. art/run.sh <dossier> 0 1 2 ...
OUT=$1; shift; HERE="$(cd "$(dirname "$0")" && pwd)"; B=${BLENDER:-/opt/dl/blender/blender}
for g in "$@"; do for p in ${PARTS:-torso head thigh shin foot arm fore hand eye lid}; do echo "$g $p"; done; done |
  xargs -P 4 -L 1 sh -c "$B -b -t 1 -P $HERE/giant.py -- $OUT \$0 \$1 2>&1 | grep -E 'Error|error|line |temps' | sed \"s/^/\$0 \$1 /\""
