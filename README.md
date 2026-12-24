# chime 5.15 (Redmi 9T / lime) kernel + device tree build

This repo holds the ported Xiaomi Redmi 9T (`lime`, board `chime`) device tree
files for the Qualcomm 5.15 BSP kernel (Xiaomi `creek-v-oss` tree), and a
GitHub Actions workflow that builds `Image`, modules, `lime-bengal-idp.dtb`,
and a flashable boot image.

## Current state

- `lime-bengal-idp.dtb` (monolithic: base + board + display) builds OK in CI.
- `Image` and modules compile OK up to vmlinux; BTF needed `pahole`
  (`dwarves` package) and that is now installed.
- No boot image has been built or flashed yet.

## Layout

- `dts/qcom/`: board files copied into `kernel_devicetree/qcom`.
- `dts/display/`: display dtsi/panel files and the neutral `dummy-dtbo.dts`.
- `configs/chime.config`: kernel config fragment (empty for now).
- `scripts/port_dts.js`: generator that ports the 4.19 LineageOS chime DTS
  into the 5.15 layout (run from the workspace root).
- `scripts/apply.sh`: copies `dts/` into a kernel_devicetree checkout and
  adds `lime-bengal-idp.dtb` to the bengal dtb list.
- `scripts/pack_boot.sh`: repacks `stock/boot.img` with the 5.15 kernel,
  DTB and first-stage modules (needs `stock/boot.img`).
- `scripts/mkdtbo.py`: builds a neutral `dtbo-empty.img` so the old 4.19
  overlays are not applied to the 5.15 DT.
- `.github/workflows/build.yml`: build + artifact upload. Manual dispatch only.

## To boot it

1. Put the current LineageOS 24 `boot.img` in `stock/boot.img`.
2. Run the `Build chime 5.15 kernel, dtb and dtbo` workflow.
3. Download `boot-5.15.img` and `dtbo-empty.img` from the run artifacts.
4. `fastboot flash dtbo dtbo-empty.img`, then `fastboot flash boot boot-5.15.img`.

## Not done yet

- Chime 4.19 drivers are not ported (SGM37603A backlight, FT8719/NT36672A
  touch, fingerprint, ST21NFC, AW amps, virtualsar). Their DTS nodes exist
  but no driver binds yet.
- Display techpack modules are not built, so the screen may stay dark.
- Camera devicetree is not included.
- No boot test has happened.
