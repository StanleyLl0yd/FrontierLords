#!/usr/bin/env bash
set -euo pipefail

output=${1:?Usage: package-pages.sh OUTPUT_TAR}
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT

for dir in public src; do
  test -d "$root/$dir" && test ! -L "$root/$dir" || exit 1
done
mkdir "$stage/src"
test -f "$root/LICENSE" && test ! -L "$root/LICENSE" || exit 1
cp -- "$root/LICENSE" "$stage/LICENSE"
for file in index.html style.css app.mjs i18n.mjs map-art.mjs map-input.mjs map-canvas.mjs save-slot.mjs; do
  source="$root/public/$file"
  test -f "$source" && test ! -L "$source" || exit 1
  cp -- "$source" "$stage/$file"
done
for file in game.mjs map.mjs economy.mjs settlement.mjs combat.mjs save.mjs rules.mjs sites.mjs; do
  source="$root/src/$file"
  test -f "$source" && test ! -L "$source" || exit 1
  cp -- "$source" "$stage/src/$file"
done
node "$root/scripts/version-assets.mjs" "$stage"
tar --format=ustar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner \
  --mode='u=rwX,go=rX' -cf "$output" -C "$stage" .
