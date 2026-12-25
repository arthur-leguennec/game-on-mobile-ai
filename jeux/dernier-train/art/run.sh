#!/bin/sh
# rendus en parallele : art/run.sh <dossier> <script.py> nom nom nom...
B="${BLENDER:-$(ls /opt/dl/b/*/blender | head -1)}"; O=$1; P=$2; shift 2; mkdir -p "$O"
H="$(cd "$(dirname "$0")" && pwd)"
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c "\"$B\" -b -noaudio -t 1 -P \"$H/$P\" -- \"$O\" {} 2>&1 | grep -E 'Error|error|line [0-9]' ; echo fait {}"
