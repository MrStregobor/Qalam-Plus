#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for source in extension/*.js; do node --check "$source"; done
node tests/unit.cjs
node tests/academic-unit.cjs
node tests/browser.cjs --start
node tests/browser.cjs
node tests/academic-browser.cjs
node tests/dashboard-browser.cjs
node tests/package.cjs
