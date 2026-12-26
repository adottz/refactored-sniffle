#!/bin/sh
# Rebuilds media.js from the FC 26 companion's engine. Run from the repository root.
set -e
T=$(mktemp -d); git archive origin/claude/focused-hopper-khujpi fc26-companion | tar -x -C "$T"
cd "$T/fc26-companion"; patch -p1 < "$OLDPWD/games/road-to-goat/tools/media.patch"; cp "$OLDPWD/games/road-to-goat/tools/media-entry.js" lib.js
npm install --silent; npx esbuild lib.js --bundle --format=iife --global-name=FCM --target=es2020,safari15 --charset=utf8 --legal-comments=none --outfile=out.js
{ head -2 "$OLDPWD/games/road-to-goat/media.js"; cat out.js; } > media.new && mv media.new "$OLDPWD/games/road-to-goat/media.js"; rm -rf "$T"
