// Port Xiaomi Redmi 9T (lime / chime) board DTS from LineageOS 4.19 kernel
// into the Xiaomi 5.15 creek (SM6225/bengal) devicetree layout.
// Run from D:\kernel_upstream: node chime-5.15/scripts/port_dts.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OLD = path.join(ROOT, 'android_kernel_xiaomi_chime/arch/arm64/boot/dts/vendor/qcom');
const OLD_DISP = OLD; // 4.19 keeps display dtsi in the same folder
const NEW_DISP = path.join(ROOT, 'vendor_qcom_proprietary_display-devicetree/display');
const OUT_QCOM = path.join(__dirname, '..', 'dts', 'qcom');
const OUT_DISP = path.join(__dirname, '..', 'dts', 'display');

fs.mkdirSync(OUT_QCOM, { recursive: true });
fs.mkdirSync(OUT_DISP, { recursive: true });

const rd = (p) => fs.readFileSync(p, 'utf8').replace(/\r/g, '');
const L = (p) => rd(p).split('\n');
const slice = (lines, a, b) => lines.slice(a - 1, b).join('\n'); // 1-based inclusive
const copy = (src, dst) => fs.writeFileSync(dst, rd(src));

// ---------- 1. chime-bengal-idp.dtsi ----------
const idpLines = L(path.join(OLD, 'bengal-idp.dtsi'));
const pinLines = L(path.join(OLD, 'bengal-pinctrl.dtsi'));

// &tlmm fpc pins .. &soc (drop the 4.19 smb1355 include block; the lime dts files include it before use)
let body = slice(idpLines, 8, 118) + '\n' + slice(idpLines, 123, 139); // ... pm6125_vadc
body = body.replace(/reg = <ADC_GPIO4_PU2>;/g, 'reg = <ADC5_GPIO4_100K_PU>;');
// 5.15 bengal-idp-pmi632.dtsi already defines mtp_batterydata.
body = body.replace(/mtp_batterydata: qcom,battery-data/g, 'chime_batterydata: qcom,battery-data');

const adcTm = `
&pm6125_adc_tm {
\trf_pa1_therm {
\t\treg = <3>;
\t\tio-channels = <&pm6125_vadc ADC5_GPIO4_100K_PU>;
\t\tqcom,ratiometric;
\t\tqcom,hw-settle-time-us = <200>;
\t};
};

&thermal_zones {
\trf-pa1-therm {
\t\tpolling-delay-passive = <0>;
\t\tpolling-delay = <0>;
\t\tthermal-governor = "user_space";
\t\tthemal-sensors = <&pm6125_adc_tm 3>;
\t\twake-capable-sensor;
\t\ttrips {
\t\t\tactive-config0 {
\t\t\t\ttemperature = <125000>;
\t\t\t\thysteresis = <1000>;
\t\t\t\ttype = "passive";
\t\t\t};
\t\t};
\t};
};
`.replace('themal-sensors', 'thermal-sensors');

let rest = slice(idpLines, 231, 437); // &pm6125_gpios .. &pm6125_pwm
rest = rest
  .replace(/pinctrl-names = "active", "sleep";/g, 'pinctrl-names = "default", "sleep";')
  .replace(/&sdc1_clk_on\s+&sdc1_cmd_on\s+&sdc1_data_on\s*\n?\s*&sdc1_rclk_on/g, '&sdc1_on')
  .replace(/&sdc1_clk_off\s+&sdc1_cmd_off\s+&sdc1_data_off\s*\n?\s*&sdc1_rclk_off/g, '&sdc1_off')
  .replace(/&sdc2_clk_on\s+&sdc2_cmd_on\s+&sdc2_data_on\s+&sdc2_cd_on/g, '&sdc2_on')
  .replace(/&sdc2_clk_off\s+&sdc2_cmd_off\s+&sdc2_data_off\s+&sdc2_cd_off/g, '&sdc2_off');

const sgm = slice(idpLines, 633, 643); // sgm37603a_bl backlight on se1_i2c
const se2Spi = slice(idpLines, 652, idpLines.length); // focaltech + novatek touch on se2_spi

const extraPins = `
/* Chime pin groups not present in the 5.15 bengal-pinctrl.dtsi */
&tlmm {
${slice(pinLines, 299, 328)}
${slice(pinLines, 330, 359)}
${slice(pinLines, 541, 631)}
${slice(pinLines, 1460, 1471)}
};

&pmi632_qg {
\tqcom,battery-data = <&chime_batterydata>;
\tqcom,tcss-enable;
\tqcom,tcss-entry-soc;
};

&fsa4480 {
\tstatus = "disabled";
};

&qupv3_se0_spi {
\tstatus = "ok";
\tirled@0 {
\t\tcompatible = "ir-spi-led";
\t\treg = <0x0>;
\t\tirda_regulator-supply = <&pm6125_l24>;
\t\tstatus = "ok";
\t\tspi-max-frequency = <19200000>;
\t};
};
`;

const chimeDtsi = `// SPDX-License-Identifier: GPL-2.0-only
/*
 * Xiaomi Redmi 9T (lime / chime) board DTS for SM6115 (bengal), 5.15 BSP.
 * Ported from LineageOS 4.19 kernel chime DTS.
 */
#include <dt-bindings/gpio/gpio.h>
#include <dt-bindings/iio/qcom,spmi-vadc.h>
#include <dt-bindings/input/input.h>
#include "bengal-thermal-overlay.dtsi"

${body}
${adcTm}
${rest}

${sgm}

${se2Spi}
${extraPins}
`;
fs.writeFileSync(path.join(OUT_QCOM, 'chime-bengal-idp.dtsi'), chimeDtsi);

// ---------- 2. battery data + panel dtsi copies ----------
for (const f of ['qg-batterydata-NVT-6000mah.dtsi', 'qg-batterydata-XWD-6000mah.dtsi']) {
  copy(path.join(OLD, f), path.join(OUT_QCOM, f));
}
for (const f of [
  'dsi-panel-nt36672a-truly-v2-video.dtsi',
  'dsi-panel-nt36672a-tianma-fhd-video.dtsi',
  'dsi-panel-ft8719-truly-fhd-vid.dtsi',
  'dsi-panel-ft8720m-xinli-v2-video.dtsi',
  'dsi-panel-nt36672d-tianma-v2-video.dtsi',
  'dsi-panel-nt36672d-xinli-v2-video.dtsi',
]) {
  copy(path.join(OLD_DISP, f), path.join(OUT_DISP, f));
}
for (const f of [
  'bengal-sde.dtsi',
  'bengal-sde-common.dtsi',
  'bengal-sde-display-common.dtsi',
  'bengal-sde-display.dtsi',
  'dsi-panel-td4330-truly-v2-singlemipi-fhd-cmd.dtsi',
  'dsi-panel-td4330-truly-v2-singlemipi-fhd-vid.dtsi',
  'dsi-panel-r66451-hd-plus-90hz-video.dtsi',
  'dsi-panel-r66451-hd-plus-90hz-cmd.dtsi',
]) {
  copy(path.join(NEW_DISP, f), path.join(OUT_DISP, f));
}

// ---------- 3. chime-sde-display.dtsi ----------
const sdeOld = rd(path.join(OLD_DISP, 'bengal-sde-display.dtsi'));
const keepLabels = new Set([
  'dsi_td4330_truly_v2_cmd', 'dsi_td4330_truly_v2_video',
  'dsi_ft8719_truly_v2_video', 'dsi_ft8720m_xinli_v2_video',
  'dsi_nt36672a_truly_v2_video', 'dsi_nt36672a_tianma_video',
  'dsi_nt36672d_tianma_v2_video', 'dsi_nt36672d_xinli_v2_video',
]);
const timingBlocks = [];
const re = /^&(\w+)\s*\{\n[\s\S]*?^\};\n/gm;
let m;
while ((m = re.exec(sdeOld)) !== null) {
  if (keepLabels.has(m[1])) timingBlocks.push(m[0]);
}
// pwm backlight / reset gpio overrides from 4.19 chime bengal-idp.dtsi
const idpAll = idpLines.join('\n');
const pwmBlocks = [];
const re2 = /^&(\w+)\s*\{\n[\s\S]*?^\};\n/gm;
while ((m = re2.exec(idpAll)) !== null) {
  if (['dsi_td4330_truly_v2_video', 'dsi_ft8719_truly_v2_video',
       'dsi_ft8720m_xinli_v2_video', 'dsi_nt36672a_truly_v2_video'].includes(m[1])) {
    pwmBlocks.push(m[0]);
  }
}
const panelList = '<&dsi_td4330_truly_v2_video &dsi_ft8719_truly_v2_video &dsi_ft8720m_xinli_v2_video &dsi_nt36672d_tianma_v2_video &dsi_nt36672a_truly_v2_video &dsi_nt36672d_xinli_v2_video>';
const chimeDisp = `// SPDX-License-Identifier: GPL-2.0-only
/*
 * Xiaomi Redmi 9T (lime / chime) display panel selection and overrides.
 */
#include "dsi-panel-nt36672a-truly-v2-video.dtsi"
#include "dsi-panel-nt36672a-tianma-fhd-video.dtsi"
#include "dsi-panel-ft8719-truly-fhd-vid.dtsi"
#include "dsi-panel-ft8720m-xinli-v2-video.dtsi"
#include "dsi-panel-nt36672d-tianma-v2-video.dtsi"
#include "dsi-panel-nt36672d-xinli-v2-video.dtsi"

${pwmBlocks.join('\n')}
${timingBlocks.join('\n')}
&sde_dsi {
\tqcom,platform-reset-gpio = <&tlmm 85 0>;
\tqcom,dsi-default-panel = ${panelList};
};

&msm_notifier {
\tpanel = ${panelList};
};
`;
fs.writeFileSync(path.join(OUT_DISP, 'chime-sde-display.dtsi'), chimeDisp);

// ---------- 4. lime board overlay + lime display overlay ----------
const limeBoard = `/dts-v1/;
/plugin/;

#include <dt-bindings/interrupt-controller/arm-gic.h>

&qupv3_se1_i2c {
	status = "disabled";
#include "smb1355.dtsi"
};

#include "bengal-idp-pmi632.dtsi"
#include "bengal-thermal-pmi632-overlay.dtsi"
#include "bengal-sde-display.dtsi"
#include "chime-sde-display.dtsi"
#include "chime-bengal-idp.dtsi"

/ {
	model = "Qualcomm Technologies, Inc. LIME BENGAL IDP";
	compatible = "qcom,bengal-idp", "qcom,bengal", "qcom,idp";
	qcom,msm-id = <444 0x10000>;
	qcom,board-id = <34 0>;
	qcom,pmic-id = <0x2D 0x25 0x0 0x0>;
};
`;
fs.writeFileSync(path.join(OUT_QCOM, 'lime-bengal-idp-overlay.dts'), limeBoard);

// Single monolithic DTB for direct use in boot.img (base + board + display).
const limeDtb = `/dts-v1/;

#include "bengal.dtsi"

&qupv3_se1_i2c {
	status = "disabled";
#include "smb1355.dtsi"
};

#include "bengal-idp-pmi632.dtsi"
#include "bengal-thermal-pmi632-overlay.dtsi"
#include "bengal-sde-display.dtsi"
#include "chime-sde-display.dtsi"
#include "chime-bengal-idp.dtsi"

/ {
	model = "Qualcomm Technologies, Inc. LIME BENGAL IDP";
	compatible = "qcom,bengal-idp", "qcom,bengal", "qcom,idp";
	qcom,msm-id = <444 0x10000>;
	qcom,board-id = <34 0>;
	qcom,pmic-id = <0x2D 0x25 0x0 0x0>;
};
`;
fs.writeFileSync(path.join(OUT_QCOM, 'lime-bengal-idp.dts'), limeDtb);

console.log('wrote dts files to', OUT_QCOM, 'and', OUT_DISP);
