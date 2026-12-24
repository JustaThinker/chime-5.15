#!/usr/bin/env bash
# Repack the LineageOS boot.img with the 5.15 kernel, monolithic lime DTB and
# first-stage modules from artifacts/. Needs stock/boot.img in this repo.
# Usage: pack_boot.sh <repo-root> <out-dir>
set -euo pipefail

REPO="${1:?repo root}"
OUT="${2:?out dir}"
STOCK="$REPO/stock/boot.img"

# Neutral dtbo image so the old 4.19 overlays are not applied to the 5.15 DT.
if [ -x "$OUT/scripts/dtc/dtc" ]; then
  "$OUT/scripts/dtc/dtc" -@ -I dts -O dtb -o dummy.dtbo "$REPO/dts/display/dummy-dtbo.dts"
  python3 "$REPO/scripts/mkdtbo.py" dummy.dtbo "$REPO/artifacts/dtbo-empty.img"
fi

if [ ! -f "$STOCK" ]; then
  echo "No stock/boot.img in repo; skipping boot.img repack."
  ls -l "$REPO/artifacts"
  exit 0
fi

WORK="$REPO/bootwork"
rm -rf "$WORK"
mkdir -p "$WORK"
cd "$WORK"

# magiskboot handles boot header v2, Image.gz, dtb and lz4 ramdisk.
curl -fL -o magisk.apk https://github.com/topjohnwu/Magisk/releases/download/v27.0/Magisk-v27.0.apk
unzip -o -q magisk.apk lib/x86_64/libmagiskboot.so
mv lib/x86_64/libmagiskboot.so magiskboot
chmod +x magiskboot

cp "$STOCK" stock-boot.img
./magiskboot unpack stock-boot.img

gzip -9 -c "$OUT/arch/arm64/boot/Image" > kernel
cp "$REPO/artifacts/dtbs/lime-bengal-idp.dtb" dtb

RELEASE=$(cat "$OUT/include/config/kernel.release")
MR="modroot/lib/modules/$RELEASE"
mkdir -p "$MR"
: > "$MR/modules.load"
MISSING=""
while IFS= read -r m; do
  m=$(echo "$m" | tr -d '\r')
  [ -z "$m" ] && continue
  f=$(find "$REPO/artifacts/modules" -name "$m" | head -n1)
  if [ -n "$f" ]; then
    cp -f "$f" "$MR/"
    if ! grep -qxF "$m" "$MR/modules.load"; then
      echo "$m" >> "$MR/modules.load"
    fi
  else
    MISSING="$MISSING $m"
  fi
done < "$REPO/src/kernel/modules.list.msm.bengal"

# Extra first-stage modules needed for lime bring-up (thermal/ADC and USB adb),
# listed in dependency-safe load order.
while IFS= read -r m; do
  m=$(echo "$m" | tr -d '\r')
  [ -z "$m" ] && continue
  f=$(find "$REPO/artifacts/modules" -name "$m" | head -n1)
  if [ -n "$f" ]; then
    cp -f "$f" "$MR/"
    if ! grep -qxF "$m" "$MR/modules.load"; then
      echo "$m" >> "$MR/modules.load"
    fi
  else
    echo "ERROR: module from modules.list.chime is missing: $m" >&2
    exit 1
  fi
done < "$REPO/modules.list.chime"

depmod -a -b modroot "$RELEASE"
echo "first-stage modules: $(grep -c . "$MR/modules.load")"
echo "not built / not found:${MISSING:- none}"

./magiskboot cpio ramdisk.cpio "mkdir 0755 lib" || true
./magiskboot cpio ramdisk.cpio "mkdir 0755 lib/modules"
./magiskboot cpio ramdisk.cpio "mkdir 0755 lib/modules/$RELEASE"
for f in "$MR"/*; do
  ./magiskboot cpio ramdisk.cpio "add 0644 lib/modules/$RELEASE/$(basename "$f") $f"
done
./magiskboot repack stock-boot.img "$REPO/artifacts/boot-5.15.img"
ls -l "$REPO/artifacts"
