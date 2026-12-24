#!/usr/bin/env python3
"""Pack a single FDT overlay into an Android/QC dtbo image with non-matching IDs.

Usage: mkdtbo.py <overlay.dtbo> <out.img>
The entry uses id/rev/custom = 0xffffffff so the bootloader skips it and keeps
the DT from boot.img (our monolithic lime-bengal-idp.dtb).
"""
import struct
import sys

MAGIC = 0xD7B7AB1E
PAGE = 2048
HDR = 32
ENT = 32


def main():
    src, dst = sys.argv[1], sys.argv[2]
    data = open(src, "rb").read()
    dt_off = (HDR + ENT + PAGE - 1) // PAGE * PAGE
    total = dt_off + len(data)
    # dt_entries_offset points right after the 32-byte header, where the entry is.
    header = struct.pack(">8I", MAGIC, total, HDR, ENT, 1, HDR, PAGE, 0)
    entry = struct.pack(">8I", len(data), dt_off,
                        0xFFFFFFFF, 0xFFFFFFFF,
                        0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF)
    img = header + entry + b"\x00" * (dt_off - HDR - ENT) + data
    with open(dst, "wb") as f:
        f.write(img)
    print("wrote", dst, len(img), "bytes")


if __name__ == "__main__":
    main()
