#!/bin/sh
set -e

if [ -z "$VITE_API_BASE_URL" ]; then
  echo "VITE_API_BASE_URL manquante (ex. https://api.mondomaine.com)" >&2
  exit 1
fi

# Repart toujours du build intact : un redémarrage avec une autre valeur fonctionne aussi.
rm -rf dist
cp -r dist-src dist

# Échappe & | \ pour que la valeur soit insérée telle quelle par sed.
VALUE=$(printf '%s' "$VITE_API_BASE_URL" | sed 's/[&|\\]/\\&/g')
find dist -type f -name '*.js' -exec sed -i "s|__VITE_API_BASE_URL__|$VALUE|g" {} +

# -s : mode SPA (toute route inconnue renvoie index.html)
exec serve -s dist -l "${PORT:-3000}"
