/**
 * Carved crest tops, drawn as SVG and lit like real woodwork:
 * a raised outer frame, a sunken panel, a cut groove following the outline, a turned wooden boss
 * holding the gold coin, turned finials with gilt tips, and a moulded cornice along the bottom.
 * Pure string builder — no Foundry globals.
 */

const W = 300, H = 130;
const BASE = 108;   // top of the cornice moulding

const SHAPES = {
  gable: {
    d: "M0,130 L0,86 C24,84 44,76 62,64 C84,50 96,46 110,36 C128,24 140,14 150,4 C160,14 172,24 190,36 C204,46 216,50 238,64 C256,76 276,84 300,86 L300,130 Z",
    medal: [150, 70, 29], finials: [[150, 5, 7]], scrolls: true
  },
  prasat: {
    d: "M0,130 L0,98 Q0,92 25,92 L25,76 Q25,70 50,70 L50,56 Q50,50 75,50 L75,38 Q75,32 100,32 L100,24 C112,22 132,14 150,0 C168,14 188,22 200,24 L200,32 Q225,32 225,38 L225,50 Q250,50 250,56 L250,70 Q275,70 275,76 L275,92 Q300,92 300,98 L300,130 Z",
    medal: [150, 76, 25], finials: [[150, 2, 6], [25, 92, 4], [275, 92, 4]], scrolls: false
  },
  arch: {
    d: "M0,130 L0,86 C0,38 66,8 150,8 C234,8 300,38 300,86 L300,130 Z",
    medal: [150, 66, 33], finials: [], scrolls: true, keystone: true
  },
  svan: {
    d: "M0,130 L0,58 L34,58 L34,76 L62,76 L62,58 L96,58 L150,4 L204,58 L238,58 L238,76 L266,76 L266,58 L300,58 L300,130 Z",
    medal: [150, 80, 25], finials: [[150, 5, 6], [17, 58, 4], [283, 58, 4]], scrolls: false
  },
  hornbill: {
    d: "M0,130 L0,74 L60,64 C56,40 46,20 40,6 C62,18 92,36 112,46 L150,8 L188,46 C208,36 238,18 260,6 C254,20 244,40 240,64 L300,74 L300,130 Z",
    medal: [150, 92, 18], finials: [[40, 7, 5], [260, 7, 5]], scrolls: false, eyes: [[124, 60], [176, 60]]
  },
  eaves: {
    d: "M0,130 L0,80 C-4,66 2,52 10,50 C14,62 22,70 40,68 C70,62 100,40 128,18 C138,10 144,6 150,2 C156,6 162,10 172,18 C200,40 230,62 260,68 C278,70 286,62 290,50 C298,52 304,66 300,80 L300,130 Z",
    medal: [150, 66, 28], finials: [[150, 3, 6], [10, 50, 4], [290, 50, 4]], scrolls: true
  },
  twin: {
    d: "M0,130 L0,82 C20,62 50,28 66,6 C80,28 100,50 120,60 C135,52 145,48 150,48 C155,48 165,52 180,60 C200,50 220,28 234,6 C250,28 280,62 300,82 L300,130 Z",
    medal: [150, 84, 23], finials: [[66, 7, 6], [234, 7, 6]], scrolls: false
  },
  crown: {
    d: "M0,130 L0,60 C10,62 24,72 40,92 C60,70 80,58 100,50 C120,30 140,14 150,4 C160,14 180,30 200,50 C220,58 240,70 260,92 C276,72 290,62 300,60 L300,130 Z",
    medal: [150, 76, 27], finials: [[150, 5, 7], [4, 60, 5], [296, 60, 5]], scrolls: true
  }
};

/** Turned wooden finial (vase-and-ball profile) standing on (x, y). s = scale. */
function finialPath(x, y, s) {
  // half-profile, from the base up: [height above base, half-width]
  const prof = [[0, 7], [2.2, 7], [2.6, 5], [4.5, 3.2], [7.5, 4.6], [10.5, 5.2], [13.5, 4.4], [15.5, 2.4], [17, 2.4], [18, 3.4], [19.2, 2.2], [21, 0]];
  const right = prof.map(([h, w]) => [x + w * s, y - h * s]);
  const left = prof.slice().reverse().map(([h, w]) => [x - w * s, y - h * s]);
  return "M" + [...right, ...left].map(([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`).join(" L") + "Z";
}

/* Dead: the coin is tarnished dark and split top to bottom by a jagged crack. */
function crackedCoin(mx, my, cr, id) {
  const pts = [[1.2, -1], [-1.4, -.62], [1.6, -.3], [-.8, .05], [1.3, .36], [-1.5, .68], [.6, 1]]
    .map(([dx, f]) => [mx + dx * cr * .09, my + f * cr]);
  const d = "M" + pts.map(p => p.map(n => n.toFixed(2)).join(",")).join(" L");
  const lit = "M" + pts.map(([x, y]) => `${(x + .9).toFixed(2)},${(y + .3).toFixed(2)}`).join(" L");
  const chip = (f, side) => { const [x, y] = pts[f]; return `M${x},${y} l${side * 2.4},-.8 l${side * .6},2.2 Z`; };
  return `<clipPath id="${id("coinclip")}"><circle cx="${mx}" cy="${my}" r="${cr}"/></clipPath>
  <g clip-path="url(#${id("coinclip")})">
    <circle cx="${mx}" cy="${my}" r="${cr}" fill="#2a2a1e" opacity=".55" style="mix-blend-mode:multiply"/>
    <circle cx="${mx}" cy="${my}" r="${cr}" fill="#5a6a52" opacity=".22" style="mix-blend-mode:color"/>
    <rect x="${mx - cr}" y="${my - cr}" width="${cr * 2}" height="${cr * 2}" fill="#0d0904" opacity=".7" mask="url(#${id("symmask")})"/>
    <path d="${lit}" fill="none" stroke="#f3dca0" stroke-opacity=".55" stroke-width=".7" stroke-linejoin="miter"/>
    <path d="${d}" fill="none" stroke="#070402" stroke-width="2.2" stroke-linejoin="miter"/>
    <path d="${chip(2, 1)} ${chip(4, -1)}" fill="#0c0703" opacity=".85"/>
  </g>`;
}

export function crestSvg({ crest = "gable", uid = "0", wx = 30, symbolUrl, woodUrl, coinUrl, metalUrl, cracked = false }) {
  const sh = SHAPES[crest] ?? SHAPES.gable;
  const [mx, my, mr] = sh.medal;
  const id = s => `bmu-${s}-${uid}`;
  const off = Math.round((wx / 100) * 800);
  const metal = `url(#${id("metal")})`;
  const cr = mr + 1;          // coin radius
  const boss = mr + 8;        // turned wooden boss around the coin

  const finials = sh.finials.map(([x, y, r]) => {
    const s = r / 6.5;
    const d = finialPath(x, y + 3 * s, s);
    const tipY = y + 3 * s - 21 * s;
    return `<path d="${d}" fill="url(#${id("woodv")})"/><path d="${d}" fill="url(#${id("turn")})"/>`
      + `<path d="${d}" fill="none" stroke="#1a0b04" stroke-width=".6" stroke-opacity=".7"/>`
      + `<circle cx="${x}" cy="${tipY + 1.2 * s}" r="${1.7 * s}" fill="${metal}"/><circle cx="${x}" cy="${tipY + 1.2 * s}" r="${1.7 * s}" fill="url(#${id("ball")})"/>`;
  }).join("");
  const eyes = (sh.eyes ?? []).map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="8.5" fill="#140a04"/><circle class="eye" cx="${x}" cy="${y}" r="5"/>`).join("");
  const keystone = sh.keystone
    ? `<g filter="url(#${id("block")})"><path d="M136,6 L164,6 L159,30 L141,30 Z" fill="url(#${id("woodv")})"/></g>` : "";

  return `
<svg class="bmu-crest-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs>
    <pattern id="${id("woodv")}" patternUnits="userSpaceOnUse" x="${-off}" y="-140" width="1100" height="688">
      <image href="${woodUrl}" width="1100" height="688" preserveAspectRatio="none"/>
    </pattern>
    <!-- cross-grain for the cornice: horizontal boards, as a joiner would cut a moulding -->
    <pattern id="${id("woodh")}" patternUnits="userSpaceOnUse" width="688" height="1100" patternTransform="rotate(90) translate(${-off / 2} 0)">
      <image href="${woodUrl}" width="1100" height="688" preserveAspectRatio="none" transform="rotate(-90) translate(-1100 0)"/>
    </pattern>
    <pattern id="${id("metal")}" patternUnits="userSpaceOnUse" x="${-off / 3}" y="0" width="512" height="368">
      <image href="${metalUrl}" width="512" height="368" preserveAspectRatio="none"/>
    </pattern>
    <radialGradient id="${id("ball")}" cx=".5" cy=".5" r=".5" fx=".34" fy=".28">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".07" stop-color="#fff4d0" stop-opacity=".85"/>
      <stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".74" stop-color="#1a0c04" stop-opacity=".55"/>
      <stop offset=".88" stop-color="#ffe2a0" stop-opacity=".4"/><stop offset="1" stop-color="#140802" stop-opacity=".85"/>
    </radialGradient>
    <!-- cylindrical shading for turned work -->
    <linearGradient id="${id("turn")}" x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
      <stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".3" stop-color="#fff2dc" stop-opacity=".22"/>
      <stop offset=".45" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".65"/>
    </linearGradient>
    <!-- turned boss: domed, light from the upper-left -->
    <radialGradient id="${id("dome")}" cx=".5" cy=".5" r=".5" fx=".38" fy=".34">
      <stop offset="0" stop-color="#fff1d8" stop-opacity=".18"/><stop offset=".6" stop-color="#000" stop-opacity="0"/>
      <stop offset=".86" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".6"/>
    </radialGradient>
    <radialGradient id="${id("coinshade")}" cx=".35" cy=".3" r=".8">
      <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#2a1606" stop-opacity=".4"/>
    </radialGradient>
    <!-- cornice profile: fillet, cove, bead, gilt fillet, fascia -->
    <linearGradient id="${id("cornice")}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0"    stop-color="#ffe9c8" stop-opacity=".30"/>
      <stop offset=".1"   stop-color="#000"    stop-opacity=".10"/>
      <stop offset=".12"  stop-color="#000"    stop-opacity=".55"/>
      <stop offset=".34"  stop-color="#fff0d8" stop-opacity=".12"/>
      <stop offset=".38"  stop-color="#000"    stop-opacity=".45"/>
      <stop offset=".47"  stop-color="#fff4e0" stop-opacity=".30"/>
      <stop offset=".6"   stop-color="#000"    stop-opacity=".40"/>
      <stop offset=".64"  stop-color="#000"    stop-opacity=".05"/>
      <stop offset=".86"  stop-color="#000"    stop-opacity=".18"/>
      <stop offset="1"    stop-color="#000"    stop-opacity=".62"/>
    </linearGradient>
    <mask id="${id("symmask")}" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <image href="${symbolUrl}" x="${mx - mr * .9}" y="${my - mr * .9}" width="${mr * 1.8}" height="${mr * 1.8}"/>
    </mask>

    <!-- The carving. One pass of light over the wood:
         raised outer frame (chamfered edge), sunken inner panel, and a cut groove inside the panel. -->
    <filter id="${id("carve")}" x="-4%" y="-6%" width="108%" height="112%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="edgeH"/>
      <feDiffuseLighting in="edgeH" surfaceScale="3.2" diffuseConstant="1.28" lighting-color="#fff" result="edgeD">
        <feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
      <feSpecularLighting in="edgeH" surfaceScale="3.2" specularConstant=".7" specularExponent="38" lighting-color="#ffe7c4" result="edgeS">
        <feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>

      <feMorphology in="SourceAlpha" operator="erode" radius="7" result="panel"/>
      <feGaussianBlur in="panel" stdDeviation="1.3" result="panelH"/>
      <feDiffuseLighting in="panelH" surfaceScale="-2.6" diffuseConstant="1.28" lighting-color="#fff" result="panelD">
        <feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>

      <feComposite in="edgeD" in2="panel" operator="out" result="frameD"/>
      <feComposite in="panelD" in2="panel" operator="in" result="panelDin"/>
      <feMerge result="diffuse"><feMergeNode in="frameD"/><feMergeNode in="panelDin"/></feMerge>
      <feComposite in="diffuse" in2="SourceAlpha" operator="in" result="diffuseIn"/>
      <feBlend in="SourceGraphic" in2="diffuseIn" mode="multiply" result="lit"/>

      <feFlood flood-color="#150802" flood-opacity=".16"/><feComposite in2="panel" operator="in" result="panelTone"/>
      <feComposite in="edgeS" in2="panel" operator="out" result="frameS"/>
      <feComposite in="frameS" in2="SourceAlpha" operator="in" result="frameSin"/>

      <feMorphology in="SourceAlpha" operator="erode" radius="12" result="g1"/>
      <feMorphology in="SourceAlpha" operator="erode" radius="13.4" result="g2"/>
      <feComposite in="g1" in2="g2" operator="out" result="groove"/>
      <feFlood flood-color="#0e0502" flood-opacity=".75"/><feComposite in2="groove" operator="in" result="grooveC"/>
      <feOffset in="groove" dx=".8" dy=".9" result="gOff"/>
      <feComposite in="gOff" in2="groove" operator="out" result="gLip"/>
      <feFlood flood-color="#ffe4c0" flood-opacity=".22"/><feComposite in2="gLip" operator="in" result="gLipC"/>

      <feMerge>
        <feMergeNode in="lit"/><feMergeNode in="panelTone"/><feMergeNode in="frameSin"/>
        <feMergeNode in="grooveC"/><feMergeNode in="gLipC"/>
      </feMerge>
    </filter>

    <!-- small carved block (keystone): chamfered edges -->
    <filter id="${id("block")}" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>
      <feDiffuseLighting in="b" surfaceScale="2.5" diffuseConstant="1.3" lighting-color="#fff" result="d">
        <feDistantLight azimuth="225" elevation="50"/></feDiffuseLighting>
      <feComposite in="d" in2="SourceAlpha" operator="in" result="dd"/>
      <feBlend in="SourceGraphic" in2="dd" mode="multiply"/>
    </filter>

    <!-- the coin's symbol, raised out of the gold -->
    <filter id="${id("emboss")}" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b"/>
      <feDiffuseLighting in="b" surfaceScale="5" diffuseConstant="1.35" lighting-color="#fff" result="d">
        <feDistantLight azimuth="225" elevation="34"/></feDiffuseLighting>
      <feComposite in="d" in2="SourceAlpha" operator="in" result="diff"/>
      <feBlend in="SourceGraphic" in2="diff" mode="multiply" result="lit"/>
      <feSpecularLighting in="b" surfaceScale="5" specularConstant="1.5" specularExponent="18" lighting-color="#fff4d2" result="s">
        <feDistantLight azimuth="225" elevation="34"/></feSpecularLighting>
      <feComposite in="s" in2="SourceAlpha" operator="in" result="spec"/>
      <feComposite in="lit" in2="spec" operator="arithmetic" k2="1" k3="1" result="top"/>
      <feMorphology in="SourceAlpha" operator="dilate" radius=".7" result="rim"/>
      <feFlood flood-color="#3a1f06" flood-opacity=".7"/><feComposite in2="rim" operator="in" result="rimc"/>
      <feOffset in="SourceAlpha" dx="1.4" dy="1.7" result="o"/><feGaussianBlur in="o" stdDeviation=".8" result="ob"/>
      <feFlood flood-color="#1f0e02" flood-opacity=".85"/><feComposite in2="ob" operator="in" result="cast"/>
      <feMerge><feMergeNode in="cast"/><feMergeNode in="rimc"/><feMergeNode in="top"/></feMerge>
    </filter>
  </defs>

  <!-- the carved board -->
  <g filter="url(#${id("carve")})">
    <path d="${sh.d}" fill="url(#${id("woodv")})"/>
  </g>
  ${keystone}

  <!-- turned wooden boss with the gold coin set in it -->
  <circle cx="${mx + 1}" cy="${my + 1.6}" r="${boss}" fill="#0c0502" opacity=".55"/>
  <circle cx="${mx}" cy="${my}" r="${boss}" fill="url(#${id("woodv")})"/>
  <circle cx="${mx}" cy="${my}" r="${boss}" fill="url(#${id("dome")})"/>
  <circle cx="${mx}" cy="${my}" r="${boss - 3.2}" fill="none" stroke="#120602" stroke-opacity=".55" stroke-width="1.1"/>
  <circle cx="${mx + .6}" cy="${my + .7}" r="${boss - 3.2}" fill="none" stroke="#ffe8c8" stroke-opacity=".16" stroke-width=".8"/>
  <circle cx="${mx}" cy="${my}" r="${cr + 1.6}" fill="#120602"/>
  <image href="${coinUrl}" x="${mx - cr}" y="${my - cr}" width="${cr * 2}" height="${cr * 2}"/>
  <circle cx="${mx}" cy="${my}" r="${cr}" fill="url(#${id("coinshade")})"/>
  <g class="sym"><g filter="url(#${id("emboss")})">
    <image href="${coinUrl}" x="${mx - cr}" y="${my - cr}" width="${cr * 2}" height="${cr * 2}" mask="url(#${id("symmask")})"/>
  </g></g>
  ${cracked ? crackedCoin(mx, my, cr, id) : ""}
  ${eyes}${finials}

  <!-- moulded cornice; it projects past the card edges -->
  <rect x="0" y="${BASE}" width="${W}" height="${H - BASE}" fill="url(#${id("woodh")})"/>
  <rect x="0" y="${BASE}" width="${W}" height="${H - BASE}" fill="url(#${id("cornice")})"/>
  <rect x="0" y="${BASE + (H - BASE) * .62}" width="${W}" height="1.6" fill="${metal}"/>
  <rect x="0" y="${BASE + (H - BASE) * .62}" width="${W}" height=".6" fill="#fff3cf" opacity=".6"/>
  <rect x="0" y="${BASE}" width="2.2" height="${H - BASE}" fill="#000" opacity=".45"/>
  <rect x="${W - 2.2}" y="${BASE}" width="2.2" height="${H - BASE}" fill="#000" opacity=".55"/>
</svg>`;
}
