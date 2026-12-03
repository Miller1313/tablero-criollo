// Fondo animado: el Salto Ángel en Canaima, con agua cayendo, neblina, aves y selva
export function angelFallsScene() {
  const birds = [0, 1, 2, 3].map((i) => `<g class="bird" style="animation-delay:${-i * 4.5}s;--y:${120 + i * 45}px;--s:${0.6 + (i % 2) * 0.3}">
      <path d="M0 0 q8 -8 16 0 q8 -8 16 0" stroke="#1f2b33" stroke-width="3" fill="none" stroke-linecap="round"><animate attributeName="d" values="M0 0 q8 -8 16 0 q8 -8 16 0;M0 0 q8 6 16 0 q8 6 16 0;M0 0 q8 -8 16 0 q8 -8 16 0" dur="0.7s" repeatCount="indefinite"/></path></g>`).join("");
  const streaks = Array.from({ length: 9 }, (_, i) => {
    const x = 880 + i * 9 + (i % 3) * 2;
    const dur = (1.1 + (i % 4) * 0.25).toFixed(2);
    return `<rect x="${x}" y="-260" width="${4 + (i % 3) * 2}" height="260" rx="3" fill="url(#streak)"><animateTransform attributeName="transform" type="translate" from="0 0" to="0 780" dur="${dur}s" begin="${(-i * 0.37).toFixed(2)}s" repeatCount="indefinite"/></rect>`;
  }).join("");
  const mist = Array.from({ length: 7 }, (_, i) => `<circle class="mist" cx="${860 + (i - 3) * 38}" cy="${640 - (i % 2) * 18}" r="${46 + (i % 3) * 14}" fill="url(#mistG)" style="animation-delay:${-i * 0.8}s"/>`).join("");
  const leaves = (x, y, s, flip, d) => `<g class="sway" style="transform-origin:${x}px ${y}px;animation-delay:${d}s" transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
      <path d="M0 0 C-10 -120 10 -220 0 -300" stroke="#1b3a1c" stroke-width="16" fill="none"/>
      ${[-1, 1].map((sd) => [0, 1, 2].map((k) => `<path d="M0 ${-300 + k * 14} C${sd * 90} ${-340 + k * 30} ${sd * 170} ${-300 + k * 60} ${sd * 230} ${-230 + k * 70} C${sd * 160} ${-270 + k * 50} ${sd * 80} ${-280 + k * 30} 0 ${-290 + k * 14}Z" fill="${k === 1 ? "#1f5a27" : "#16451d"}"/>`).join("")).join("")}
    </g>`;
  return `<div class="scene">
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f9fd6"/><stop offset=".55" stop-color="#9fdcf5"/><stop offset="1" stop-color="#ffe2a8"/></linearGradient>
      <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff8d6" stop-opacity=".95"/><stop offset=".4" stop-color="#ffe9a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
      <radialGradient id="cloudG"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".7" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="cliffA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b2f1e"/><stop offset=".35" stop-color="#a4583a"/><stop offset=".6" stop-color="#c27a56"/><stop offset="1" stop-color="#6a3522"/></linearGradient>
      <linearGradient id="cliffFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c93ad"/><stop offset="1" stop-color="#a7c1d3"/></linearGradient>
      <linearGradient id="streak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#e6f8ff" stop-opacity="0"/></linearGradient>
      <linearGradient id="fallBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f8ff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity=".9"/></linearGradient>
      <radialGradient id="mistG"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fc3d6"/><stop offset="1" stop-color="#1b6f7e"/></linearGradient>
      <linearGradient id="jungleFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8a4a"/><stop offset="1" stop-color="#1f5a2d"/></linearGradient>
      <clipPath id="fallClip"><path d="M872 205 L958 205 L990 700 L842 700 Z"/></clipPath>
    </defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <circle cx="1300" cy="170" r="190" fill="url(#sun)"/>
    <g class="clouds">
      <g class="cloud" style="animation-duration:90s"><ellipse cx="200" cy="120" rx="160" ry="38" fill="url(#cloudG)"/><ellipse cx="290" cy="100" rx="110" ry="40" fill="url(#cloudG)"/></g>
      <g class="cloud" style="animation-duration:120s;animation-delay:-50s"><ellipse cx="900" cy="80" rx="200" ry="34" fill="url(#cloudG)"/><ellipse cx="1000" cy="62" rx="120" ry="34" fill="url(#cloudG)"/></g>
      <g class="cloud" style="animation-duration:150s;animation-delay:-20s"><ellipse cx="1350" cy="250" rx="140" ry="26" fill="url(#cloudG)"/></g>
    </g>
    <path d="M0 520 L60 330 L260 300 L330 520 Z M300 520 L380 380 L560 360 L620 520 Z M1180 520 L1250 340 L1480 320 L1560 520 Z" fill="url(#cliffFar)" opacity=".85"/>
    <path d="M560 760 L610 240 Q640 196 700 190 L1160 182 Q1215 186 1235 230 L1300 760 Z" fill="url(#cliffA)"/>
    ${[640, 700, 760, 820, 1040, 1100, 1160, 1210].map((x, i) => `<path d="M${x} ${200 + (i % 3) * 8} L${x + 12 + (i % 2) * 10} 760" stroke="#3e1f12" stroke-width="${3 + (i % 3)}" opacity=".35"/>`).join("")}
    <path d="M598 260 Q640 186 704 184 L1160 176 Q1222 180 1244 246 Q1180 214 1100 220 Q960 206 860 214 Q720 218 598 260Z" fill="#2f7d39"/>
    <path d="M620 240 Q700 200 790 204 Q720 224 640 262Z" fill="#3f9a48"/>
    <path d="M872 205 L958 205 L990 700 L842 700 Z" fill="url(#fallBase)"/>
    <g clip-path="url(#fallClip)">${streaks}</g>
    <path d="M0 700 Q200 640 420 690 Q620 740 860 690 Q1100 640 1300 690 Q1460 720 1600 690 L1600 900 L0 900 Z" fill="url(#jungleFar)"/>
    <ellipse cx="900" cy="730" rx="330" ry="46" fill="url(#lake)"/>
    <g class="shimmer">${[0, 1, 2, 3, 4].map((i) => `<path d="M${760 + i * 60} ${722 + (i % 2) * 14} q14 -5 28 0" stroke="#d8fbff" stroke-width="3" fill="none" opacity=".8"/>`).join("")}</g>
    ${mist}
    ${birds}
    <g class="fireflies">${Array.from({ length: 14 }, (_, i) => `<circle cx="${100 + i * 105}" cy="${780 + (i % 4) * 20}" r="3" fill="#fff6a0" style="animation-delay:${-i * 0.6}s"/>`).join("")}</g>
    ${leaves(90, 930, 1.25, false, 0)}${leaves(250, 960, 0.9, true, -1.4)}${leaves(1480, 940, 1.3, true, -0.7)}${leaves(1340, 980, 0.85, false, -2)}
    <path d="M0 900 Q120 790 260 840 Q380 870 470 900 Z M1600 900 Q1470 780 1320 830 Q1200 870 1120 900 Z" fill="#0f2f14"/>
  </svg></div>`;
}
