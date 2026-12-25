#!/usr/bin/env bash
# Rend tous les petits objets en parallele. art/runprops.sh <dossier> [noms...]
OUT=$1; shift; HERE="$(cd "$(dirname "$0")" && pwd)"; B=${BLENDER:-/opt/dl/blender/blender}
if [ $# = 0 ]; then set -- $(python3 - "$HERE/props.py" <<'P'
import re,sys
s=open(sys.argv[1]).read(); d=eval(re.search(r"LIST = (dict\(.*?\)\))\n",s,re.S).group(1))
print(*[f"{k}{i}" for k,(n,_) in d.items() for i in range(n)])
P
); fi
printf '%s\n' "$@" | xargs -P 4 -n 6 sh -c "$B -b -t 1 -P $HERE/props.py -- $OUT \"\$@\" 2>&1 | grep -E 'Error|line |temps'" _
