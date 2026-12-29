#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -f .env ]; then cp .env.example .env; fi
if ! command -v node >/dev/null 2>&1; then echo "Node.js 22.5+ is required. Install it from https://nodejs.org"; exit 1; fi
node -e "const [maj,min]=process.versions.node.split('.').map(Number); if(maj<22 || (maj===22 && min<5)){console.error('Node.js 22.5 or newer is required. Found '+process.versions.node); process.exit(1)}"
node server.js
