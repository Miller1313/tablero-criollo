// Ajusta el proyecto Android que genera Capacitor: permisos, pantalla horizontal, ícono y pantalla de inicio
const fs = require("fs");
const path = require("path");
const res = "android/app/src/main/res";

// 1) Permisos y orientación
const mf = "android/app/src/main/AndroidManifest.xml";
let xml = fs.readFileSync(mf, "utf8");
for (const p of ["RECORD_AUDIO", "MODIFY_AUDIO_SETTINGS", "VIBRATE", "INTERNET", "ACCESS_NETWORK_STATE"]) {
  if (!xml.includes(`android.permission.${p}"`)) xml = xml.replace("</manifest>", `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`);
}
if (!xml.includes("screenOrientation")) xml = xml.replace(/<activity\b/, '<activity\n            android:screenOrientation="sensorLandscape"');
fs.writeFileSync(mf, xml);

// 2) Pantalla completa (sin barra de estado)
const st = path.join(res, "values/styles.xml");
if (fs.existsSync(st)) {
  let s = fs.readFileSync(st, "utf8");
  if (!s.includes("windowFullscreen")) s = s.replace(/(<style name="AppTheme.NoActionBar"[^>]*>)/, `$1\n        <item name="android:windowFullscreen">true</item>`);
  fs.writeFileSync(st, s);
}

// 3) Ícono y pantalla de inicio
const assets = "android-assets";
const dens = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
for (const d of Object.keys(dens)) {
  const dir = path.join(res, `mipmap-${d}`);
  if (!fs.existsSync(dir)) continue;
  for (const f of ["ic_launcher.png", "ic_launcher_round.png"]) fs.copyFileSync(path.join(assets, `icon-${d}.png`), path.join(dir, f));
  fs.copyFileSync(path.join(assets, `fg-${d}.png`), path.join(dir, "ic_launcher_foreground.png"));
}
const bg = path.join(res, "values/ic_launcher_background.xml");
fs.writeFileSync(bg, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#123D1C</color>\n</resources>\n`);
for (const dir of fs.readdirSync(res)) {
  const f = path.join(res, dir, "splash.png");
  if (dir.startsWith("drawable") && fs.existsSync(f)) fs.copyFileSync(path.join(assets, "splash.png"), f);
}
console.log("Proyecto Android ajustado ✔");
