#!/usr/bin/env bash
# Apply our chime 5.15 device tree files into a checked-out kernel_devicetree tree.
# Usage: apply.sh <path-to-kernel_devicetree-repo>
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
DT="${1:?usage: apply.sh <kernel_devicetree repo>}"

cp -f "$HERE"/dts/display/*.dtsi "$HERE"/dts/display/*.dts "$HERE"/dts/qcom/*.dtsi "$HERE"/dts/qcom/*.dts "$DT/qcom/"

# Add the two lime overlays to the bengal board list in qcom/Makefile.
node - "$DT/qcom/Makefile" <<'EOF'
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
if (s.includes('lime-bengal-idp-overlay.dtbo')) {
  console.log('qcom/Makefile already patched');
} else {
  const lines = s.split(/(?<=\n)/);
  const i = lines.findIndex((l) => /^\s*bengal-idp-usbc-overlay\.dtbo\s*\\\s*$/.test(l.replace(/\r?\n$/, '')));
  if (i < 0) { console.error('anchor not found in qcom/Makefile'); process.exit(1); }
  const eol = lines[i].endsWith('\r\n') ? '\r\n' : '\n';
  lines.splice(i + 1, 0,
    '\t\tlime-bengal-idp-overlay.dtbo \\' + eol,
    '\t\tlime-sde-display-overlay.dtbo \\' + eol);
  fs.writeFileSync(f, lines.join(''));
  console.log('patched qcom/Makefile');
}
EOF
