#!/usr/bin/env bash
# Headless Chrome (Remotion + Playwright) on Ubuntu 24.04 needs libnss3 /
# libnspr4, which are missing from this image. Without root we fetch the two
# debs and unpack them into .deps/lib, then LD_LIBRARY_PATH picks them up.
set -euo pipefail
cd "$(dirname "$0")/.."

DEST=".deps/lib"
TMP=".deps/tmp"
mkdir -p "$DEST" "$TMP"

if [ -f "$DEST/libnss3.so" ] && [ -f "$DEST/libnspr4.so" ]; then
  echo "browser libs already present in $DEST"
  exit 0
fi

fetch_deb() {
  local pkg="$1"
  local file
  file=$(curl -s http://archive.ubuntu.com/ubuntu/dists/noble/main/binary-amd64/Packages.gz \
    | gunzip \
    | awk -v p="$pkg" 'BEGIN{RS=""} $0 ~ "^Package: " p "\\n" {print}' \
    | awk -F': ' '/^Filename:/{print $2}' | head -1)
  if [ -z "$file" ]; then
    echo "could not resolve $pkg" >&2
    return 1
  fi
  echo "downloading $pkg ($file)"
  curl -sSL -o "$TMP/$pkg.deb" "http://archive.ubuntu.com/ubuntu/$file"
  dpkg -x "$TMP/$pkg.deb" "$TMP/$pkg"
  find "$TMP/$pkg" -name '*.so*' -exec cp -a {} "$DEST/" \;
}

fetch_deb libnspr4
fetch_deb libnss3
rm -rf "$TMP"
ls "$DEST" | head
echo "done — .deps/lib is ready"
