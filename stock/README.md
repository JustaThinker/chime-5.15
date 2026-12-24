# stock/boot.img

Put the current LineageOS 24 `boot.img` for Redmi 9T (`lime`) here, as
`stock/boot.img`. The CI `Pack boot and dtbo images` step uses its header and
ramdisk, swaps in the 5.15 kernel, the `lime-bengal-idp.dtb` and the first
stage modules, and uploads `boot-5.15.img` and `dtbo-empty.img`.

Do not flash `boot-5.15.img` before the build that creates it succeeds.
