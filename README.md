# chime 5.15 (Redmi 9T / lime) kernel + device tree build

This repo holds the ported Xiaomi Redmi 9T (`lime`, board `chime`) device tree
files for the Qualcomm 5.15 BSP kernel (Xiaomi `creek-v-oss` tree), and a
GitHub Actions workflow that builds `Image`, modules, `bengal.dtb` and the
`lime` dtbo overlays.

## Layout

- `dts/qcom/`: files copied into `kernel_devicetree/qcom` (board overlay,
  chime board dtsi, battery data, overlays).
- `dts/display/`: display dtsi/panel files, also copied into
  `kernel_devicetree/qcom` for the single-tree build.
- `configs/chime.config`: kernel config fragment (empty for now).
- `scripts/port_dts.js`: generator that ports the 4.19 LineageOS chime DTS
  into the 5.15 layout (run from the workspace root).
- `scripts/apply.sh`: copies `dts/` into a kernel_devicetree checkout and
  patches `qcom/Makefile` to add the two `lime` overlays.
- `.github/workflows/build.yml`: clones the creek kernel + devicetree, uses
  clang-r450784e, builds `Image`, `modules`, `dtbs`.

## Not done yet

- No build has run; DTS compile errors are expected on the first CI run.
- Chime 4.19 drivers are not ported (SGM37603A backlight, FT8719/NT36672A
  touch, fingerprint, ST21NFC, AW amps, virtualsar). Their DTS nodes exist
  but no driver binds yet.
- Camera devicetree (`chime-camera-macro-citrus.dtsi`) is not included.
- 5.15 display techpack source and GKI modules/vendor_dlkm boot setup not
  done.
