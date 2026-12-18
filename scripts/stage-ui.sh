#!/bin/sh
set -eu

dest=$1
version=$2
src=$(CDPATH= cd -- "$(dirname "$0")/../ui" && pwd)

# Kandev imports the entry at /bundle?v=VERSION. Relative imports don't
# inherit that query. Keep every dependency under a versioned directory so
# a same-tab upgrade gets a fresh module graph. /ui/ serves the package root.
mkdir -p "$dest/ui"
cp -R "$src/src" "$dest/ui/v$version"
sed "s|\"\\./src/|\"./ui/ui/v$version/|g" "$src/bundle.js" > "$dest/ui/bundle.js"
