#!/bin/sh
# deux fichiers ne doivent pas définir le même nom global
cd "$(dirname "$0")/../game"; T=$(mktemp); cat pieces.js sim.js data.js sit1.js sit2.js sit3.js sit4.js gfx.js vue.js portrait.js sound.js main.js | sed "s/^'use strict';//" > $T.js; node --check $T.js && grep -ohE "^(async )?function [a-zA-Z0-9_]+" *.js | sort | uniq -d
