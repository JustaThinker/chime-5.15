# chime 5.15 full kernel source (Redmi 9T / lime / POCO M3 / citrus)

This is a complete, self-contained kernel source tree for Xiaomi SM6115
(`bengal`) devices: Redmi 9T / 9 Power / Note 9 4G (`lime`, `lemon`, `pomelo`)
and POCO M3 (`citrus`, board name `chime`).

It is based on Xiaomi's Qualcomm 5.15 BSP `creek-v-oss` tree
(`MiCode/Xiaomi_Kernel_OpenSource`, branch `creek-v-oss`, Linux 5.15.167) with
the Chime device tree and build helpers already applied in-tree.

## What is included

- Full Xiaomi 5.15 BSP kernel source (`arch/`, `drivers/`, `kernel/`, ...).
- Device trees merged at `arch/arm64/boot/dts/vendor/`:
  - `MiCode/kernel_devicetree` (`creek-v-oss`)
  - Chime files: `lime-bengal-idp.dts`, `chime-bengal-idp.dtsi`, display
    dtsi/panel files, battery data.
  - `qcom/Makefile` patched to build monolithic `lime-bengal-idp.dtb`.
- Config fragment: `arch/arm64/configs/vendor/chime.config` (also copied at
  `chime/configs/chime.config`).
- Extras under `chime/`:
  - `chime/scripts/pack_boot.sh`: repacks `chime/stock/boot.img` with the
    built 5.15 kernel, lime DTB and first-stage modules.
  - `chime/scripts/mkdtbo.py`: builds neutral `dtbo-empty.img`.
  - `chime/scripts/apply.sh`, `chime/scripts/port_dts.js`: DTS helpers.
  - `chime/dts/`: original chime DTS source copies (already applied).
  - `chime/stock/boot.img`: LineageOS 24 AOSP boot image used as repack base.
- GitHub Actions workflow `.github/workflows/build.yml`: builds `Image`,
  modules, DTBs, `boot-5.15.img` and `dtbo-empty.img` from this tree.

## Build on Linux

Use clang r450784e (Android 13 / 5.10 clang) or a compatible Clang 14:

```bash
export PATH=/path/to/clang-r450784e/bin:$PATH
OUT=$PWD/out
MAKE=(make -C . O="$OUT"
  CC=clang LD=ld.lld AR=llvm-ar NM=llvm-nm OBJCOPY=llvm-objcopy
  OBJDUMP=llvm-objdump STRIP=llvm-strip READELF=llvm-readelf LLVM_IAS=1
  ARCH=arm64 CROSS_COMPILE=aarch64-linux-gnu-)

"${MAKE[@]}" gki_defconfig
scripts/kconfig/merge_config.sh -m -O "$OUT" "$OUT/.config" \
  arch/arm64/configs/vendor/bengal_GKI.config \
  arch/arm64/configs/vendor/chime.config
scripts/config --file "$OUT/.config" -d WERROR \
  -d LTO_CLANG -d LTO_CLANG_FULL -d LTO_CLANG_THIN -d CFI_CLANG
"${MAKE[@]}" olddefconfig
"${MAKE[@]}" -j"$(nproc)" dtbs
"${MAKE[@]}" -j"$(nproc)" Image modules
```

Outputs:
- `out/arch/arm64/boot/Image`
- `out/arch/arm64/boot/dts/vendor/qcom/lime-bengal-idp.dtb`
- `out/arch/arm64/boot/dts/vendor/qcom/bengal.dtb`
- `out/**/*.ko`

Or run the `Build chime 5.15 kernel, dtb and dtbo` GitHub Actions workflow.

## Boot image

`chime/stock/boot.img` is the LineageOS 24 (Android 17, 2026-11) boot image.
`pack_boot.sh` needs `artifacts/` (from the build/CI) and produces
`artifacts/boot-5.15.img` and `artifacts/dtbo-empty.img`. The earlier stock
boot image had an Android 11 ramdisk and was replaced.

## Current gaps

- No boot test has been run yet.
- Chime 4.19 drivers are not ported: SGM37603A backlight, FT8719/NT36672A
  touch, fingerprint, ST21NFC, AW amps, virtualsar. DTS nodes exist but no
  driver binds yet.
- Display techpack modules are not built, so the screen may stay dark.
- Camera devicetree is not included.
