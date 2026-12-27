#!/bin/sh
# Збірка: npm install && npm run build. Готові файли лягають в assets/, GitHub Pages віддає їх як є.
set -e
npx esbuild src/main.js --bundle --minify --target=es2021 --format=iife --outfile=assets/site.js
npx esbuild src/site.css --minify --outfile=assets/site.css
