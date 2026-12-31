#!/bin/bash
# Doppio clic per provare il gioco sul Mac. Per chiudere: Ctrl+C.
cd "$(dirname "$0")" || exit 1
export PATH="$PWD/.strumenti/node/bin:$PATH"
[ -d node_modules ] || npm ci
npm run build && npx vite preview --host --open
