#!/bin/sh
# les quatre niveaux en parallele : sh test/bal.sh [parties]
cd "$(dirname "$0")"; for l in 0 1 3 5; do node balance.js ${1:-80} $l > /tmp/bal$l.txt & done; wait; cat /tmp/bal0.txt /tmp/bal1.txt /tmp/bal3.txt /tmp/bal5.txt
