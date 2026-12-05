#!/bin/bash
# Mac: double-click to start the tour planner on this computer only.
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
[ -d .next ] || npm run build
open http://localhost:3000
npx next start -H 127.0.0.1 -p 3000
