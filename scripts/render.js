/**
 * Pure markup builder for the By Mist Undone landing overlay.
 * No Foundry globals here, so the same code drives the in-game overlay and the offline preview.
 */

import { crestSvg } from "./crest.js";

const MARKS = {
  fallen: "Crossed into the Mist",
  dying: "At the Threshold"
};

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

/** Stable 0–100 value per actor, used to pick which part of the wood board each card shows. */
function hashPct(id, salt) {
  let h = salt;
  for (const ch of String(id)) h = (h * 33 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 101;
}

/** Stable small tilt per actor so cards don't jump around between renders. */
function tiltFor(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 41) - 20) / 10; // -2.0 .. 2.0 deg
}

/* Two silk cords that hang from the bottom of a card and stream to the right in the wind.
   Shapes are pre-computed keyframes (a travelling ripple); the last frame equals the first, so the loop is seamless. */
const CORDS = ["M95.0,0.0 L96.1,6.7 L97.6,13.3 L99.4,19.8 L101.5,26.2 L103.8,32.6 L106.3,38.9 L109.1,45.0 L112.2,51.1 L115.5,56.9 L119.3,62.6 L123.4,67.9 L127.9,72.9 L132.9,77.6 L138.1,81.8 L143.7,85.6 L149.5,89.1 L155.5,92.2 L161.7,95.1 L167.9,97.8 L174.1,100.5 L180.2,103.3 L186.3,106.2 L192.3,109.4 L198.2,112.7 L203.9,116.4 L209.5,120.1 L215.0,124.0 L220.6,127.9 L226.2,131.6 L232.1,135.0 L238.1,138.0 L244.5,140.4 L251.0,142.0 L257.8,142.7;M95.0,0.0 L96.2,6.7 L97.8,13.2 L99.7,19.7 L101.9,26.1 L104.3,32.4 L106.9,38.7 L109.6,44.9 L112.6,51.0 L115.7,56.9 L119.2,62.8 L122.9,68.4 L127.0,73.8 L131.5,78.8 L136.4,83.5 L141.6,87.8 L147.2,91.6 L153.1,94.9 L159.2,97.8 L165.5,100.4 L171.9,102.6 L178.3,104.8 L184.7,106.8 L191.1,109.0 L197.5,111.4 L203.7,114.0 L209.8,116.9 L215.8,120.1 L221.6,123.5 L227.4,127.1 L233.1,130.7 L238.9,134.2 L244.8,137.5 L250.9,140.3 L257.3,142.5;M95.0,0.0 L96.2,6.7 L97.9,13.2 L99.9,19.7 L102.3,26.0 L104.9,32.2 L107.7,38.4 L110.6,44.5 L113.7,50.5 L116.8,56.5 L120.2,62.4 L123.7,68.2 L127.4,73.8 L131.5,79.2 L135.9,84.3 L140.7,89.1 L145.9,93.5 L151.4,97.4 L157.3,100.7 L163.4,103.6 L169.7,106.0 L176.2,107.9 L182.8,109.6 L189.4,111.1 L196.0,112.5 L202.6,114.0 L209.1,115.8 L215.5,117.9 L221.9,120.3 L228.1,123.0 L234.1,126.1 L240.0,129.3 L245.9,132.7 L251.8,136.0 L257.8,139.0;M95.0,0.0 L96.2,6.7 L97.9,13.2 L100.1,19.6 L102.6,25.9 L105.4,32.0 L108.5,38.1 L111.7,44.0 L115.0,49.9 L118.4,55.8 L121.9,61.6 L125.4,67.3 L129.1,73.0 L132.9,78.6 L137.0,84.0 L141.3,89.2 L146.0,94.1 L151.0,98.6 L156.5,102.6 L162.2,106.2 L168.3,109.1 L174.7,111.5 L181.2,113.3 L187.8,114.7 L194.5,115.8 L201.2,116.6 L207.9,117.4 L214.6,118.3 L221.3,119.4 L227.9,120.9 L234.4,122.8 L240.8,125.1 L247.0,127.7 L253.1,130.6 L259.1,133.7;M95.0,0.0 L96.2,6.7 L97.9,13.2 L100.1,19.6 L102.7,25.8 L105.7,31.9 L108.9,37.9 L112.4,43.7 L116.0,49.4 L119.8,55.0 L123.6,60.6 L127.4,66.2 L131.3,71.7 L135.2,77.2 L139.2,82.7 L143.4,88.0 L147.7,93.2 L152.3,98.2 L157.2,102.9 L162.4,107.1 L168.1,110.9 L174.0,114.0 L180.3,116.6 L186.8,118.5 L193.4,119.8 L200.1,120.7 L206.9,121.1 L213.7,121.3 L220.4,121.5 L227.2,121.7 L233.9,122.2 L240.6,123.1 L247.3,124.4 L253.8,126.1 L260.2,128.3;M95.0,0.0 L96.2,6.7 L97.8,13.2 L100.0,19.6 L102.5,25.9 L105.5,32.0 L108.9,37.8 L112.5,43.5 L116.4,49.1 L120.5,54.5 L124.7,59.8 L128.9,65.0 L133.2,70.3 L137.5,75.5 L141.7,80.8 L146.0,86.0 L150.3,91.3 L154.7,96.4 L159.3,101.4 L164.1,106.1 L169.2,110.6 L174.6,114.6 L180.4,118.1 L186.6,120.9 L193.0,123.1 L199.6,124.6 L206.3,125.4 L213.0,125.7 L219.8,125.6 L226.6,125.2 L233.3,124.7 L240.1,124.3 L246.8,124.1 L253.6,124.3 L260.3,125.0;M95.0,0.0 L96.1,6.7 L97.7,13.3 L99.7,19.7 L102.2,26.0 L105.0,32.1 L108.3,38.0 L112.0,43.7 L116.0,49.2 L120.3,54.4 L124.7,59.5 L129.3,64.5 L134.0,69.3 L138.8,74.2 L143.5,79.0 L148.1,83.9 L152.8,88.9 L157.3,93.8 L161.9,98.8 L166.6,103.7 L171.4,108.5 L176.4,113.1 L181.7,117.3 L187.3,121.0 L193.2,124.3 L199.5,126.8 L206.0,128.6 L212.7,129.7 L219.4,130.1 L226.2,129.9 L232.9,129.2 L239.6,128.2 L246.3,127.0 L253.0,126.0 L259.7,125.2;M95.0,0.0 L96.1,6.7 L97.6,13.3 L99.4,19.8 L101.7,26.1 L104.4,32.4 L107.5,38.4 L111.0,44.1 L114.9,49.7 L119.2,54.9 L123.8,59.9 L128.6,64.7 L133.6,69.3 L138.6,73.7 L143.8,78.1 L149.0,82.5 L154.1,86.9 L159.1,91.4 L164.1,96.0 L169.0,100.7 L173.8,105.4 L178.7,110.1 L183.7,114.6 L188.9,119.0 L194.3,123.0 L200.1,126.5 L206.2,129.5 L212.5,131.8 L219.1,133.3 L225.9,134.0 L232.6,134.0 L239.3,133.2 L246.0,132.0 L252.6,130.4 L259.1,128.7;M95.0,0.0 L96.1,6.7 L97.5,13.3 L99.3,19.8 L101.4,26.2 L103.9,32.5 L106.7,38.7 L110.0,44.6 L113.6,50.3 L117.7,55.7 L122.1,60.8 L126.9,65.6 L132.0,70.1 L137.2,74.3 L142.7,78.4 L148.2,82.3 L153.7,86.1 L159.3,90.0 L164.7,94.0 L170.1,98.1 L175.4,102.3 L180.6,106.7 L185.7,111.1 L190.8,115.5 L196.0,119.8 L201.4,124.0 L207.0,127.8 L212.8,131.2 L219.0,133.9 L225.5,135.9 L232.1,137.1 L238.9,137.5 L245.6,137.1 L252.3,135.9 L258.8,134.2;M95.0,0.0 L96.1,6.7 L97.5,13.3 L99.3,19.8 L101.3,26.3 L103.6,32.6 L106.3,38.9 L109.2,44.9 L112.6,50.8 L116.3,56.5 L120.4,61.8 L124.9,66.9 L129.8,71.5 L135.0,75.9 L140.5,79.8 L146.2,83.5 L152.0,87.0 L157.9,90.3 L163.8,93.6 L169.7,97.0 L175.5,100.4 L181.2,104.1 L186.8,107.9 L192.2,111.9 L197.6,116.0 L202.9,120.1 L208.3,124.3 L213.8,128.2 L219.5,131.8 L225.5,135.0 L231.8,137.5 L238.3,139.3 L245.0,140.3 L251.7,140.3 L258.5,139.5;M95.0,0.0 L96.1,6.7 L97.6,13.3 L99.4,19.8 L101.5,26.2 L103.8,32.6 L106.3,38.9 L109.1,45.0 L112.2,51.1 L115.5,56.9 L119.3,62.6 L123.4,67.9 L127.9,72.9 L132.9,77.6 L138.1,81.8 L143.7,85.6 L149.5,89.1 L155.5,92.2 L161.7,95.1 L167.9,97.8 L174.1,100.5 L180.2,103.3 L186.3,106.2 L192.3,109.4 L198.2,112.7 L203.9,116.4 L209.5,120.1 L215.0,124.0 L220.6,127.9 L226.2,131.6 L232.1,135.0 L238.1,138.0 L244.5,140.4 L251.0,142.0 L257.8,142.7", "M205.0,0.0 L206.3,8.1 L208.1,16.2 L210.3,24.1 L213.0,31.9 L216.2,39.5 L219.9,46.8 L224.1,53.9 L228.8,60.7 L233.9,67.1 L239.5,73.2 L245.4,79.0 L251.5,84.5 L257.8,89.8 L264.2,95.0 L270.6,100.1 L277.0,105.3 L283.3,110.6 L289.5,116.0 L295.7,121.5 L301.7,127.1 L307.7,132.8 L313.8,138.3 L320.0,143.7 L326.5,148.8 L333.3,153.4 L340.5,157.4 L348.1,160.6 L356.0,162.9 L364.1,164.2 L372.4,164.5 L380.6,163.9 L388.7,162.6 L396.7,160.7 L404.7,158.5;M205.0,0.0 L206.3,8.1 L208.0,16.2 L210.2,24.1 L212.7,32.0 L215.7,39.7 L219.1,47.2 L222.9,54.4 L227.2,61.4 L232.1,68.1 L237.4,74.4 L243.1,80.3 L249.2,85.8 L255.7,91.0 L262.3,95.8 L269.1,100.5 L276.0,105.0 L282.9,109.5 L289.8,114.1 L296.5,118.8 L303.1,123.7 L309.6,128.8 L316.0,134.0 L322.3,139.3 L328.6,144.5 L335.1,149.7 L341.7,154.5 L348.7,158.9 L356.1,162.6 L363.8,165.5 L371.8,167.5 L379.9,168.4 L388.2,168.3 L396.3,167.3 L404.4,165.4;M205.0,0.0 L206.3,8.1 L208.1,16.2 L210.2,24.1 L212.7,32.0 L215.5,39.7 L218.7,47.3 L222.2,54.8 L226.1,62.0 L230.5,69.0 L235.4,75.6 L240.8,81.8 L246.7,87.6 L252.9,93.0 L259.5,97.9 L266.4,102.4 L273.5,106.5 L280.8,110.5 L288.1,114.3 L295.4,118.1 L302.6,122.0 L309.7,126.1 L316.7,130.5 L323.6,135.1 L330.3,139.9 L336.9,144.8 L343.4,149.8 L350.1,154.6 L356.9,159.2 L364.0,163.4 L371.5,166.9 L379.3,169.5 L387.3,171.2 L395.6,171.8 L403.8,171.3;M205.0,0.0 L206.4,8.1 L208.2,16.1 L210.5,24.1 L213.0,31.9 L215.8,39.6 L218.9,47.3 L222.3,54.8 L225.9,62.2 L229.9,69.4 L234.4,76.3 L239.3,82.9 L244.6,89.2 L250.5,95.0 L256.8,100.3 L263.5,105.1 L270.5,109.4 L277.8,113.2 L285.3,116.6 L292.9,119.8 L300.5,122.9 L308.1,126.0 L315.7,129.2 L323.2,132.7 L330.5,136.5 L337.7,140.5 L344.6,144.9 L351.5,149.5 L358.3,154.1 L365.2,158.7 L372.2,163.0 L379.4,166.9 L387.0,170.2 L394.8,172.7 L402.9,174.1;M205.0,0.0 L206.4,8.1 L208.4,16.1 L210.8,24.0 L213.5,31.8 L216.5,39.4 L219.7,47.0 L223.1,54.5 L226.7,61.9 L230.5,69.2 L234.7,76.4 L239.1,83.3 L244.0,89.9 L249.2,96.2 L255.0,102.1 L261.3,107.5 L267.9,112.3 L275.0,116.5 L282.4,120.2 L290.0,123.3 L297.8,126.1 L305.6,128.5 L313.5,130.8 L321.4,133.2 L329.3,135.7 L337.0,138.4 L344.6,141.6 L352.1,145.1 L359.4,149.0 L366.5,153.1 L373.5,157.4 L380.5,161.7 L387.7,165.8 L395.0,169.5 L402.7,172.6;M205.0,0.0 L206.5,8.1 L208.5,16.1 L211.1,23.9 L214.0,31.6 L217.3,39.2 L220.7,46.6 L224.4,54.0 L228.2,61.3 L232.1,68.6 L236.2,75.7 L240.4,82.8 L245.0,89.7 L249.8,96.3 L255.0,102.7 L260.7,108.7 L266.8,114.2 L273.3,119.2 L280.3,123.5 L287.7,127.2 L295.4,130.2 L303.2,132.7 L311.2,134.7 L319.3,136.4 L327.4,137.9 L335.5,139.5 L343.5,141.2 L351.5,143.3 L359.3,145.8 L367.0,148.7 L374.5,152.0 L381.9,155.7 L389.2,159.7 L396.4,163.6 L403.6,167.5;M205.0,0.0 L206.5,8.1 L208.6,16.1 L211.2,23.9 L214.3,31.5 L217.8,38.9 L221.6,46.3 L225.6,53.5 L229.8,60.6 L234.0,67.6 L238.4,74.6 L242.8,81.6 L247.3,88.5 L251.9,95.3 L256.8,101.9 L262.0,108.3 L267.5,114.4 L273.5,120.1 L279.9,125.3 L286.7,129.8 L294.0,133.7 L301.6,136.8 L309.5,139.3 L317.5,141.1 L325.7,142.4 L333.8,143.3 L342.0,144.1 L350.2,144.8 L358.4,145.8 L366.5,147.1 L374.6,148.9 L382.5,151.2 L390.2,154.0 L397.8,157.2 L405.3,160.7;M205.0,0.0 L206.4,8.1 L208.5,16.1 L211.2,23.9 L214.4,31.5 L218.0,38.9 L222.0,46.1 L226.3,53.1 L230.8,59.9 L235.5,66.7 L240.3,73.4 L245.1,80.1 L250.0,86.8 L254.9,93.4 L259.8,100.0 L264.8,106.5 L270.0,112.9 L275.5,119.0 L281.3,124.9 L287.5,130.3 L294.2,135.1 L301.3,139.3 L308.8,142.7 L316.6,145.4 L324.6,147.3 L332.7,148.4 L340.9,149.0 L349.2,149.2 L357.4,149.2 L365.7,149.1 L373.9,149.3 L382.1,149.8 L390.3,150.9 L398.3,152.5 L406.3,154.7;M205.0,0.0 L206.4,8.1 L208.4,16.1 L211.0,23.9 L214.1,31.6 L217.7,39.0 L221.7,46.1 L226.2,53.0 L231.0,59.7 L236.1,66.2 L241.3,72.6 L246.6,78.9 L252.0,85.1 L257.3,91.4 L262.7,97.7 L268.0,104.0 L273.3,110.2 L278.7,116.5 L284.2,122.6 L289.9,128.5 L296.0,134.1 L302.4,139.2 L309.3,143.7 L316.6,147.6 L324.3,150.6 L332.2,152.8 L340.3,154.1 L348.6,154.6 L356.8,154.5 L365.0,154.0 L373.2,153.2 L381.4,152.4 L389.6,151.8 L397.8,151.5 L406.1,151.8;M205.0,0.0 L206.3,8.1 L208.2,16.1 L210.6,24.0 L213.6,31.7 L217.0,39.2 L221.0,46.4 L225.4,53.4 L230.2,60.0 L235.5,66.4 L241.0,72.5 L246.7,78.4 L252.5,84.2 L258.4,90.0 L264.3,95.7 L270.2,101.5 L276.0,107.4 L281.7,113.3 L287.4,119.3 L293.1,125.2 L298.9,131.0 L304.9,136.7 L311.2,142.0 L317.8,146.9 L324.9,151.1 L332.3,154.6 L340.1,157.3 L348.2,159.0 L356.4,159.8 L364.6,159.8 L372.8,159.0 L381.0,157.8 L389.0,156.3 L397.1,154.7 L405.2,153.2;M205.0,0.0 L206.3,8.1 L208.1,16.2 L210.3,24.1 L213.0,31.9 L216.2,39.5 L219.9,46.8 L224.1,53.9 L228.8,60.7 L233.9,67.1 L239.5,73.2 L245.4,79.0 L251.5,84.5 L257.8,89.8 L264.2,95.0 L270.6,100.1 L277.0,105.3 L283.3,110.6 L289.5,116.0 L295.7,121.5 L301.7,127.1 L307.7,132.8 L313.8,138.3 L320.0,143.7 L326.5,148.8 L333.3,153.4 L340.5,157.4 L348.1,160.6 L356.0,162.9 L364.1,164.2 L372.4,164.5 L380.6,163.9 L388.7,162.6 L396.7,160.7 L404.7,158.5"];

function cordsSvg(i, assetBase, uid, animate = true, cut = false) {
  const begin = `-${(i * 0.73).toFixed(2)}s`;
  const rope = `bmu-rope-${uid}`, metal = `bmu-cmetal-${uid}`, ball = `bmu-cball-${uid}`;
  const mkDefs = u => `<defs>
    <pattern id="bmu-rope-${u}" patternUnits="userSpaceOnUse" width="153" height="102">
      <image href="${assetBase}/rope.webp" width="153" height="102" preserveAspectRatio="none"/></pattern>
    <pattern id="bmu-cmetal-${u}" patternUnits="userSpaceOnUse" width="256" height="184">
      <image href="${assetBase}/metal-gold.webp" width="256" height="184" preserveAspectRatio="none"/></pattern>
    <radialGradient id="bmu-cball-${u}" cx=".5" cy=".5" r=".5" fx=".34" fy=".28">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".07" stop-color="#fff4d0" stop-opacity=".85"/>
      <stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#2a1606" stop-opacity=".12"/>
      <stop offset=".74" stop-color="#1a0c04" stop-opacity=".6"/><stop offset=".86" stop-color="#ffe2a0" stop-opacity=".45"/>
      <stop offset=".95" stop-color="#3a1f06" stop-opacity=".55"/><stop offset="1" stop-color="#140802" stop-opacity=".85"/></radialGradient>
  </defs>`;
  const defs = mkDefs(uid);
  if (cut) {
    // severed: a short limp stub with a frayed end hangs from each knot; the cut-off tails hang still below
    return `<svg class="bmu-cords is-cut" viewBox="0 0 560 300" aria-hidden="true">${defs}${[95, 205].map((x, k) => {
      const stub = `M${x},0 C${x + 1.4},8 ${x - 1.2},15 ${x + .4},24`;
      const fray = [[-3.2, 5.5], [-1, 7], [1.4, 6.6], [3.6, 4.8]]
        .map(([dx, dy]) => `<path class="fray" d="M${x + .4},23 q${dx * .4},${dy * .6} ${dx},${dy}"/>`).join("");
      const y = 46 + k * 9, tail = `M${x + 8},${y} C${x + 34},${y + 9} ${x + 66},${y + 3} ${x + 118},${y + 30}`;
      const tfray = [[-4, -3], [-4.4, .4], [-3, 3]]
        .map(([dx, dy]) => `<path class="fray" d="M${x + 8},${y} l${dx},${dy}"/>`).join("");
      return `<path class="cord" d="${stub}"/><path class="cord-rope" d="${stub}" stroke="url(#${rope})"/>${fray}`
        + `<g class="tail"><path class="cord" d="${tail}" pathLength="100"/><path class="cord-rope" d="${tail}" pathLength="100" stroke="url(#${rope})"/>`
        + `<path class="tassel" d="${tail}" pathLength="100"/><path class="tassel-rope" d="${tail}" pathLength="100" stroke="url(#${rope})"/>${tfray}</g>`
        + `<circle cx="${x}" cy="3" r="7" fill="url(#${metal})" stroke="#2a1404" stroke-width="1.2"/><circle cx="${x}" cy="3" r="7" fill="url(#${ball})"/>`;
    }).join("")}</svg>`;
  }
  // Each cord is drawn once into its own layer; the graphics card swings and ripples it (no per-frame redraw).
  return `<div class="bmu-cords" aria-hidden="true">${CORDS.map((d, k) => {
    const first = d.split(";")[0];
    const x = k ? 205 : 95, u = `${uid}-${k}`;
    const svg = `<svg viewBox="0 0 560 300">${mkDefs(u)}`
      + `<path class="cord" d="${first}" pathLength="100"/>`
      + `<path class="cord-rope" d="${first}" pathLength="100" stroke="url(#bmu-rope-${u})"/>`
      + `<path class="tassel" d="${first}" pathLength="100"/>`
      + `<path class="tassel-rope" d="${first}" pathLength="100" stroke="url(#bmu-rope-${u})"/>`
      + `<circle cx="${x}" cy="3" r="7" fill="url(#bmu-cmetal-${u})" stroke="#2a1404" stroke-width="1.2"/><circle cx="${x}" cy="3" r="7" fill="url(#bmu-cball-${u})"/>`
      + `<ellipse cx="${x - 2.3}" cy=".4" rx="1.5" ry=".95" fill="#fff" opacity=".9" transform="rotate(-30 ${x - 2.3} .4)"/></svg>`;
    const ox = `--ox:${(x / 560 * 100).toFixed(2)}%`;
    const t = (sec, off) => `animation-duration:${sec.toFixed(2)}s;animation-delay:-${(i * 0.73 + off).toFixed(2)}s`;
    return animate
      ? `<i class="cord-swing is-anim" style="${ox};${t(5.2 + k * 0.7, k * 1.3)}"><i class="cord-wave is-anim" style="${ox};${t(3.1 + k * 0.45, k * 0.6)}">${svg}</i></i>`
      : `<i class="cord-swing" style="${ox}"><i class="cord-wave" style="${ox}">${svg}</i></i>`;
  }).join("")}</div>`;
}

/**
 * Integrity as a row of soul lamps: lit (orange) for each point, burnt-out for spent points,
 * ghost-green flames for each point below zero. 5 lamps minimum, up to 10.
 */
/* Drawn flames: three layers (outer, middle, white-hot core) whose outlines lick, ripple and curl.
   Pre-computed looping keyframes; every lamp gets its own speed and starting point, so no two flames match. */
const FLAME = {"outer": "M19.3,62.0 L12.3,58.5 L10.2,55.0 L9.9,51.5 L10.7,48.0 L11.8,44.5 L12.4,41.0 L12.8,37.5 L13.1,34.0 L13.7,30.5 L14.6,27.0 L15.6,23.5 L16.4,20.0 L17.0,16.5 L17.8,13.0 L18.9,9.5 L20.2,6.0 L20.2,6.0 L19.8,9.5 L20.0,13.0 L20.7,16.5 L21.8,20.0 L23.4,23.5 L25.3,27.0 L27.0,30.5 L28.1,34.0 L28.6,37.5 L28.9,41.0 L29.3,44.5 L30.0,48.0 L30.5,51.5 L30.0,55.0 L27.7,58.5 L20.7,62.0Z;M19.4,62.0 L12.7,58.3 L10.3,54.6 L9.4,50.9 L9.9,47.2 L11.2,43.5 L12.6,39.7 L13.5,36.0 L14.1,32.3 L14.7,28.6 L15.6,24.9 L16.5,21.2 L17.3,17.5 L17.8,13.8 L18.0,10.1 L18.3,6.3 L18.8,2.6 L18.8,2.6 L19.2,6.3 L20.1,10.1 L21.4,13.8 L23.1,17.5 L24.9,21.2 L26.5,24.9 L27.7,28.6 L28.2,32.3 L28.5,36.0 L28.9,39.7 L29.7,43.5 L30.6,47.2 L30.8,50.9 L29.7,54.6 L27.2,58.3 L20.6,62.0Z;M19.4,62.0 L13.2,58.5 L10.7,55.0 L9.3,51.5 L9.2,48.0 L10.2,44.5 L11.8,41.0 L13.3,37.5 L14.5,34.0 L15.3,30.5 L16.2,27.0 L17.2,23.5 L18.1,20.0 L18.6,16.5 L18.7,13.0 L18.5,9.5 L18.0,6.0 L18.0,6.0 L19.3,9.5 L20.8,13.0 L22.5,16.5 L24.3,20.0 L25.8,23.5 L26.9,27.0 L27.4,30.5 L27.7,34.0 L28.1,37.5 L29.0,41.0 L30.0,44.5 L30.7,48.0 L30.5,51.5 L29.1,55.0 L26.7,58.5 L20.6,62.0Z;M19.4,62.0 L13.4,58.7 L11.3,55.4 L9.7,52.1 L9.0,48.8 L9.3,45.5 L10.6,42.3 L12.3,39.0 L13.8,35.7 L15.1,32.4 L16.1,29.1 L17.2,25.8 L18.3,22.5 L19.1,19.2 L19.5,15.9 L19.3,12.7 L18.4,9.4 L18.4,9.4 L20.1,12.7 L21.7,15.9 L23.3,19.2 L24.7,22.5 L25.6,25.8 L26.2,29.1 L26.4,32.4 L26.9,35.7 L27.7,39.0 L29.0,42.3 L30.1,45.5 L30.4,48.8 L29.8,52.1 L28.5,55.4 L26.5,58.7 L20.6,62.0Z;M19.3,62.0 L13.3,58.5 L11.7,55.0 L10.4,51.5 L9.4,48.0 L9.1,44.5 L9.7,41.0 L11.0,37.5 L12.6,34.0 L14.1,30.5 L15.3,27.0 L16.5,23.5 L17.7,20.0 L19.0,16.5 L19.9,13.0 L20.2,9.5 L19.8,6.0 L19.8,6.0 L21.1,9.5 L22.3,13.0 L23.3,16.5 L24.1,20.0 L24.5,23.5 L24.8,27.0 L25.2,30.5 L26.2,34.0 L27.6,37.5 L29.0,41.0 L29.8,44.5 L29.8,48.0 L29.2,51.5 L28.2,55.0 L26.7,58.5 L20.7,62.0Z;M19.3,62.0 L12.9,58.3 L11.6,54.6 L11.0,50.9 L10.2,47.2 L9.6,43.5 L9.5,39.7 L10.3,36.0 L11.6,32.3 L13.0,28.6 L14.4,24.9 L15.6,21.2 L16.8,17.5 L18.2,13.8 L19.7,10.1 L20.8,6.3 L21.2,2.6 L21.2,2.6 L21.7,6.3 L22.2,10.1 L22.5,13.8 L22.8,17.5 L23.0,21.2 L23.5,24.9 L24.5,28.6 L26.1,32.3 L27.7,36.0 L29.0,39.7 L29.4,43.5 L29.3,47.2 L28.9,50.9 L28.4,54.6 L27.2,58.3 L20.7,62.0Z;M19.2,62.0 L12.4,58.5 L11.1,55.0 L11.0,51.5 L11.0,48.0 L10.6,44.5 L10.3,41.0 L10.5,37.5 L11.3,34.0 L12.5,30.5 L13.7,27.0 L14.9,23.5 L16.0,20.0 L17.4,16.5 L19.0,13.0 L20.6,9.5 L22.0,6.0 L22.0,6.0 L21.6,9.5 L21.5,13.0 L21.5,16.5 L21.6,20.0 L22.1,23.5 L23.2,27.0 L24.8,30.5 L26.6,34.0 L28.1,37.5 L28.9,41.0 L29.1,44.5 L29.1,48.0 L29.2,51.5 L29.0,55.0 L27.7,58.5 L20.8,62.0Z;M19.3,62.0 L12.2,58.7 L10.6,55.4 L10.6,52.1 L11.2,48.8 L11.5,45.5 L11.5,42.3 L11.5,39.0 L11.9,35.7 L12.7,32.4 L13.8,29.1 L14.9,25.8 L15.8,22.5 L16.9,19.2 L18.2,15.9 L19.8,12.7 L21.6,9.4 L21.6,9.4 L20.8,12.7 L20.6,15.9 L20.7,19.2 L21.2,22.5 L22.3,25.8 L23.9,29.1 L25.8,32.4 L27.4,35.7 L28.5,39.0 L28.9,42.3 L29.1,45.5 L29.4,48.8 L29.8,52.1 L29.7,55.4 L27.9,58.7 L20.7,62.0Z;M19.3,62.0 L12.3,58.5 L10.2,55.0 L9.9,51.5 L10.7,48.0 L11.8,44.5 L12.4,41.0 L12.8,37.5 L13.1,34.0 L13.7,30.5 L14.6,27.0 L15.6,23.5 L16.4,20.0 L17.0,16.5 L17.8,13.0 L18.9,9.5 L20.2,6.0 L20.2,6.0 L19.8,9.5 L20.0,13.0 L20.7,16.5 L21.8,20.0 L23.4,23.5 L25.3,27.0 L27.0,30.5 L28.1,34.0 L28.6,37.5 L28.9,41.0 L29.3,44.5 L30.0,48.0 L30.5,51.5 L30.0,55.0 L27.7,58.5 L20.7,62.0Z", "mid": "M19.5,62.0 L14.2,59.3 L13.0,56.6 L13.1,53.9 L13.5,51.2 L13.9,48.5 L13.9,45.9 L13.9,43.2 L14.1,40.5 L14.6,37.8 L15.4,35.1 L16.2,32.4 L16.9,29.7 L17.8,27.0 L18.9,24.3 L20.5,21.6 L22.2,19.0 L22.2,19.0 L21.2,21.6 L20.7,24.3 L20.6,27.0 L20.9,29.7 L21.7,32.4 L22.9,35.1 L24.3,37.8 L25.6,40.5 L26.4,43.2 L26.7,45.9 L26.9,48.5 L27.1,51.2 L27.4,53.9 L27.2,56.6 L25.8,59.3 L20.5,62.0Z;M19.5,62.0 L14.3,59.3 L12.8,56.6 L12.5,53.9 L13.2,51.2 L14.0,48.5 L14.6,45.7 L14.8,43.0 L15.0,40.3 L15.3,37.6 L15.7,34.9 L16.2,32.2 L16.6,29.5 L16.8,26.8 L17.1,24.1 L17.8,21.4 L18.7,18.7 L18.7,18.7 L18.4,21.4 L18.8,24.1 L19.5,26.8 L20.6,29.5 L22.1,32.2 L23.7,34.9 L25.1,37.6 L26.0,40.3 L26.5,43.0 L26.7,45.7 L27.0,48.5 L27.5,51.2 L27.8,53.9 L27.4,56.6 L25.7,59.3 L20.5,62.0Z;M19.5,62.0 L14.7,59.5 L12.8,57.0 L12.1,54.5 L12.5,52.0 L13.5,49.6 L14.5,47.1 L15.3,44.6 L15.7,42.1 L16.0,39.6 L16.4,37.1 L16.8,34.6 L17.0,32.1 L16.9,29.6 L16.5,27.1 L16.2,24.7 L15.9,22.2 L15.9,22.2 L16.8,24.7 L18.1,27.1 L19.6,29.6 L21.3,32.1 L23.0,34.6 L24.5,37.1 L25.5,39.6 L26.0,42.1 L26.3,44.6 L26.7,47.1 L27.3,49.6 L27.9,52.0 L28.0,54.5 L27.2,57.0 L25.3,59.5 L20.5,62.0Z;M19.5,62.0 L15.0,59.5 L13.1,57.1 L12.1,54.6 L11.9,52.1 L12.6,49.6 L13.8,47.2 L15.0,44.7 L15.8,42.2 L16.5,39.8 L17.0,37.3 L17.5,34.8 L17.9,32.3 L17.9,29.9 L17.4,27.4 L16.6,24.9 L15.5,22.5 L15.5,22.5 L17.2,24.9 L19.0,27.4 L20.8,29.9 L22.5,32.3 L23.9,34.8 L24.9,37.3 L25.4,39.8 L25.6,42.2 L25.9,44.7 L26.6,47.2 L27.4,49.6 L27.9,52.1 L27.7,54.6 L26.7,57.1 L24.9,59.5 L20.5,62.0Z;M19.5,62.0 L15.1,59.3 L13.6,56.6 L12.4,53.9 L11.8,51.2 L11.9,48.5 L12.8,45.9 L14.1,43.2 L15.3,40.5 L16.3,37.8 L17.2,35.1 L18.0,32.4 L18.7,29.7 L19.3,27.0 L19.4,24.3 L18.8,21.6 L17.8,19.0 L17.8,19.0 L19.5,21.6 L21.0,24.3 L22.4,27.0 L23.5,29.7 L24.2,32.4 L24.5,35.1 L24.7,37.8 L25.0,40.5 L25.6,43.2 L26.5,45.9 L27.3,48.5 L27.6,51.2 L27.1,53.9 L26.2,56.6 L24.8,59.3 L20.5,62.0Z;M19.5,62.0 L15.0,59.3 L13.8,56.6 L12.9,53.9 L12.2,51.2 L11.8,48.5 L12.2,45.7 L13.2,43.0 L14.5,40.3 L15.7,37.6 L16.8,34.9 L17.9,32.2 L19.1,29.5 L20.2,26.8 L21.2,24.1 L21.6,21.4 L21.3,18.7 L21.3,18.7 L22.2,21.4 L22.9,24.1 L23.4,26.8 L23.7,29.5 L23.8,32.2 L23.7,34.9 L23.9,37.6 L24.5,40.3 L25.5,43.0 L26.5,45.7 L27.1,48.5 L27.1,51.2 L26.7,53.9 L26.0,56.6 L25.0,59.3 L20.5,62.0Z;M19.5,62.0 L14.7,59.5 L13.8,57.0 L13.3,54.5 L12.8,52.0 L12.4,49.6 L12.2,47.1 L12.7,44.6 L13.7,42.1 L14.9,39.6 L16.1,37.1 L17.3,34.6 L18.6,32.1 L20.2,29.6 L21.8,27.1 L23.2,24.7 L24.1,22.2 L24.1,22.2 L23.9,24.7 L23.6,27.1 L23.3,29.6 L23.0,32.1 L22.8,34.6 L22.9,37.1 L23.5,39.6 L24.5,42.1 L25.7,44.6 L26.6,47.1 L26.9,49.6 L26.8,52.0 L26.6,54.5 L26.3,57.0 L25.3,59.5 L20.5,62.0Z;M19.4,62.0 L14.4,59.5 L13.4,57.1 L13.4,54.6 L13.4,52.1 L13.2,49.6 L13.0,47.2 L13.0,44.7 L13.6,42.2 L14.5,39.8 L15.6,37.3 L16.6,34.8 L17.7,32.3 L19.1,29.9 L20.9,27.4 L22.7,24.9 L24.5,22.5 L24.5,22.5 L23.5,24.9 L22.7,27.4 L22.1,29.9 L21.9,32.3 L22.0,34.8 L22.6,37.3 L23.7,39.8 L25.0,42.2 L26.1,44.7 L26.7,47.2 L26.8,49.6 L26.8,52.1 L26.9,54.6 L26.8,57.1 L25.7,59.5 L20.6,62.0Z;M19.5,62.0 L14.2,59.3 L13.0,56.6 L13.1,53.9 L13.5,51.2 L13.9,48.5 L13.9,45.9 L13.9,43.2 L14.1,40.5 L14.6,37.8 L15.4,35.1 L16.2,32.4 L16.9,29.7 L17.8,27.0 L18.9,24.3 L20.5,21.6 L22.2,19.0 L22.2,19.0 L21.2,21.6 L20.7,24.3 L20.6,27.0 L20.9,29.7 L21.7,32.4 L22.9,35.1 L24.3,37.8 L25.6,40.5 L26.4,43.2 L26.7,45.9 L26.9,48.5 L27.1,51.2 L27.4,53.9 L27.2,56.6 L25.8,59.3 L20.5,62.0Z", "core": "M19.7,62.0 L16.7,60.4 L16.1,58.7 L16.1,57.1 L16.1,55.5 L15.9,53.8 L15.7,52.2 L15.6,50.6 L15.7,48.9 L16.1,47.3 L16.7,45.7 L17.3,44.0 L18.0,42.4 L19.1,40.8 L20.4,39.1 L21.8,37.5 L23.2,35.9 L23.2,35.9 L22.3,37.5 L21.5,39.1 L20.9,40.8 L20.5,42.4 L20.5,44.0 L20.8,45.7 L21.6,47.3 L22.5,48.9 L23.3,50.6 L23.8,52.2 L24.0,53.8 L24.1,55.5 L24.1,57.1 L24.1,58.7 L23.4,60.4 L20.3,62.0Z;M19.7,62.0 L16.6,60.5 L15.9,58.9 L15.9,57.4 L16.3,55.8 L16.4,54.3 L16.3,52.7 L16.2,51.2 L16.0,49.6 L16.1,48.1 L16.2,46.5 L16.3,45.0 L16.5,43.4 L16.8,41.9 L17.3,40.3 L18.2,38.8 L19.3,37.3 L19.3,37.3 L18.7,38.8 L18.4,40.3 L18.4,41.9 L18.8,43.4 L19.6,45.0 L20.6,46.5 L21.8,48.1 L22.9,49.6 L23.6,51.2 L24.0,52.7 L24.1,54.3 L24.3,55.8 L24.5,57.4 L24.3,58.9 L23.5,60.5 L20.3,62.0Z;M19.7,62.0 L16.6,60.6 L15.7,59.1 L15.6,57.7 L16.0,56.2 L16.6,54.8 L16.9,53.3 L16.9,51.9 L16.8,50.4 L16.7,49.0 L16.7,47.5 L16.5,46.1 L16.2,44.6 L15.8,43.2 L15.6,41.7 L15.6,40.3 L15.9,38.8 L15.9,38.8 L16.0,40.3 L16.5,41.7 L17.4,43.2 L18.6,44.6 L20.0,46.1 L21.4,47.5 L22.6,49.0 L23.4,50.4 L23.9,51.9 L24.1,53.3 L24.3,54.8 L24.6,56.2 L24.7,57.7 L24.4,59.1 L23.4,60.6 L20.3,62.0Z;M19.7,62.0 L16.8,60.5 L15.7,58.9 L15.3,57.4 L15.6,55.9 L16.2,54.3 L16.9,52.8 L17.4,51.3 L17.6,49.7 L17.7,48.2 L17.8,46.7 L17.7,45.1 L17.4,43.6 L16.8,42.1 L16.1,40.5 L15.4,39.0 L14.8,37.5 L14.8,37.5 L15.8,39.0 L17.0,40.5 L18.5,42.1 L20.0,43.6 L21.4,45.1 L22.6,46.7 L23.4,48.2 L23.8,49.7 L24.0,51.3 L24.1,52.8 L24.4,54.3 L24.7,55.9 L24.7,57.4 L24.2,58.9 L23.1,60.5 L20.3,62.0Z;M19.7,62.0 L17.0,60.4 L15.9,58.7 L15.2,57.1 L15.2,55.5 L15.7,53.8 L16.5,52.2 L17.3,50.6 L18.0,48.9 L18.5,47.3 L18.9,45.7 L19.2,44.0 L19.4,42.4 L19.2,40.8 L18.6,39.1 L17.8,37.5 L16.8,35.9 L16.8,35.9 L18.1,37.5 L19.5,39.1 L20.9,40.8 L22.1,42.4 L23.0,44.0 L23.6,45.7 L23.8,47.3 L23.8,48.9 L23.8,50.6 L24.1,52.2 L24.4,53.8 L24.7,55.5 L24.5,57.1 L23.9,58.7 L22.9,60.4 L20.3,62.0Z;M19.7,62.0 L17.1,60.5 L16.1,58.9 L15.4,57.4 L15.0,55.8 L15.1,54.3 L15.8,52.7 L16.7,51.2 L17.7,49.6 L18.5,48.1 L19.4,46.5 L20.2,45.0 L20.9,43.4 L21.5,41.9 L21.6,40.3 L21.4,38.8 L20.7,37.3 L20.7,37.3 L21.7,38.8 L22.6,40.3 L23.3,41.9 L23.8,43.4 L23.9,45.0 L23.8,46.5 L23.5,48.1 L23.4,49.6 L23.5,51.2 L23.9,52.7 L24.3,54.3 L24.4,55.8 L24.2,57.4 L23.6,58.9 L22.8,60.5 L20.3,62.0Z;M19.7,62.0 L17.0,60.6 L16.3,59.1 L15.7,57.7 L15.2,56.2 L15.0,54.8 L15.3,53.3 L15.9,51.9 L16.9,50.4 L17.9,49.0 L18.9,47.5 L20.0,46.1 L21.2,44.6 L22.4,43.2 L23.4,41.7 L24.0,40.3 L24.1,38.8 L24.1,38.8 L24.4,40.3 L24.5,41.7 L24.3,43.2 L24.0,44.6 L23.5,46.1 L23.0,47.5 L22.8,49.0 L22.9,50.4 L23.3,51.9 L23.8,53.3 L24.1,54.8 L24.2,56.2 L23.9,57.7 L23.6,59.1 L23.0,60.6 L20.3,62.0Z;M19.7,62.0 L16.9,60.5 L16.3,58.9 L16.0,57.4 L15.7,55.9 L15.3,54.3 L15.2,52.8 L15.5,51.3 L16.1,49.7 L16.9,48.2 L17.8,46.7 L18.8,45.1 L20.0,43.6 L21.4,42.1 L22.9,40.5 L24.2,39.0 L25.2,37.5 L25.2,37.5 L24.6,39.0 L24.0,40.5 L23.3,42.1 L22.6,43.6 L22.1,45.1 L21.8,46.7 L22.0,48.2 L22.5,49.7 L23.2,51.3 L23.7,52.8 L24.0,54.3 L24.0,55.9 L23.9,57.4 L23.7,58.9 L23.2,60.5 L20.3,62.0Z;M19.7,62.0 L16.7,60.4 L16.1,58.7 L16.1,57.1 L16.1,55.5 L15.9,53.8 L15.7,52.2 L15.6,50.6 L15.7,48.9 L16.1,47.3 L16.7,45.7 L17.3,44.0 L18.0,42.4 L19.1,40.8 L20.4,39.1 L21.8,37.5 L23.2,35.9 L23.2,35.9 L22.3,37.5 L21.5,39.1 L20.9,40.8 L20.5,42.4 L20.5,44.0 L20.8,45.7 L21.6,47.3 L22.5,48.9 L23.3,50.6 L23.8,52.2 L24.0,53.8 L24.1,55.5 L24.1,57.1 L24.1,58.7 L23.4,60.4 L20.3,62.0Z"};

function flameSvg(state, seed, k, animate = true) {
  // pseudo-random but stable per card + lamp
  const r = n => { const x = Math.sin((seed + 1) * 12.9898 + k * 78.233 + n * 37.719) * 43758.5453; return x - Math.floor(x); };
  const base = state === "ghost" ? 1.9 : 1.05;                    // ghost fire moves slower, heavier
  // Each layer is drawn once into its own layer; the graphics card stretches and leans it (no per-frame redraw).
  const layer = (cls, key, n) => {
    const dur = (base * (0.85 + r(n) * 0.5)).toFixed(2);
    const begin = (-r(n + 3) * 3).toFixed(2);
    const first = FLAME[key].slice(0, FLAME[key].indexOf(";"));
    const svg = `<svg class="flame-svg" viewBox="0 0 40 64" preserveAspectRatio="xMidYMax meet"><path class="${cls}" d="${first}"/></svg>`;
    return animate
      ? `<span class="fl fl-${cls} is-anim" style="animation-duration:${dur}s;animation-delay:${begin}s">${svg}</span>`
      : `<span class="fl fl-${cls}">${svg}</span>`;
  };
  const ember = n => {
    const rad = 0.7 + r(n + 13) * 0.6, size = rad * 2;                   // in flame units (flame is 40 × 64)
    const x = 14 + r(n + 7) * 12, d = (1.6 + r(n + 9) * 1.8).toFixed(2), b = (-r(n + 11) * 4).toFixed(2);
    const pct = v => `${(v / size * 100).toFixed(0)}%`;                  // a flame-unit distance as a % of this ember
    return `<span class="ember" style="left:${((x - rad) / 40 * 100).toFixed(1)}%;top:${((20 - rad) / 64 * 100).toFixed(1)}%;`
      + `width:${(size / 40 * 100).toFixed(2)}%;--y0:${pct(18)};--x1:${pct(3)};--y1:${pct(-22)};animation-duration:${d}s;animation-delay:${b}s"></span>`;
  };
  return layer("fo", "outer", 1) + layer("fm", "mid", 2) + layer("fc", "core", 3) + (animate ? ember(4) + ember(5) : "");
}

/* Ghost-fire colour: pale teal at −1…−5, drifting to sickly green by −15. t = 0 … 1 */
const GHOST_TEAL  = { fo: [31, 140, 118], fm: [111, 230, 204], fc: [239, 255, 251], glow: [111, 230, 204], glow2: [63, 174, 150] };
const GHOST_GREEN = { fo: [23, 144, 74],  fm: [94, 232, 138],  fc: [236, 255, 240], glow: [94, 232, 138],  glow2: [30, 160, 80] };
function ghostColors(t) {
  const mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",");
  const c = {};
  for (const k of Object.keys(GHOST_TEAL)) c[k] = mix(GHOST_TEAL[k], GHOST_GREEN[k]);
  return `--g-fo:rgb(${c.fo});--g-fm:rgb(${c.fm});--g-fc:rgb(${c.fc});--g-glow:${c.glow};--g-glow2:${c.glow2}`;
}

/* A dead lamp: a thin thread of smoke curling up from the wick. */
const SMOKE = `<svg class="smoke-svg" viewBox="0 0 12 48" preserveAspectRatio="xMidYMax meet">`
  + `<path class="smoke" d="M6,47 C4.6,40 7.6,36 6.2,30 C4.8,24 2.6,21 4.6,15 C6.4,9.5 9.2,7 7.4,1"/></svg>`;

function soulRow(value, isGM, seed = 0, animate = true, dead = false) {
  const v = Number.isFinite(value) ? Math.trunc(value) : 5;
  // Above 0: one orange flame per point (5 lamps, up to 10).   0: all out.
  // −1 … −5: one green flame per point, relit lamp by lamp.
  // −6 … −15: all five burn green and grow steadily taller, wilder and creepier (capped at −15).
  const neg = v < 0;
  const lamps = 5;
  const lit = v > 0 ? Math.min(v, lamps) : 0;
  const green = neg ? Math.min(-v, 5) : 0;
  const dread = neg ? Math.min(Math.max(-v - 5, 0), 10) : 0;      // 0 … 10 (−6 → 1, −15 → 10)
  const grow = (1 + dread * 0.1).toFixed(2);                        // up to 2× tall
  const wild = (1 + dread * 0.35).toFixed(2);                       // sway strength
  const speed = Math.max(0.9, 3.2 - dread * 0.23).toFixed(2);       // faster waver
  const lean = (dread * 3).toFixed(1);                              // up to 30° toward the mist
  const ghosts = Math.max(dread - 4, 0);                             // faces from −10 (1) to −15 (6)
  const faceCycle = (20 - ghosts * 2).toFixed(1);                   // and they come more often the deeper it goes
  let html = "";
  for (let k = 0; k < lamps; k++) {
    const state = dead ? "snuffed" : neg ? (k < green ? "ghost" : "out") : (k < lit ? "lit" : "out");
    const fire = state === "snuffed" ? SMOKE : state === "out" ? "" : flameSvg(state, seed, k, animate);
    const face = animate && state === "ghost" && ghosts > 0 ? `<b class="face"></b>` : "";
    html += `<span class="lamp ${state}" style="--k:${k}"><i class="flame">${fire}${face}</i><b class="cup"></b></span>`;
  }
  // GM controls: ±1 on top, ±5 underneath
  const down = isGM ? `<span class="soul-btns"><button type="button" class="soul-btn" data-integrity="-1" title="Lower Integrity by 1">−</button>`
    + `<button type="button" class="soul-btn is-five" data-integrity="-5" title="Lower Integrity by 5">−5</button></span>` : "";
  const up = isGM ? `<span class="soul-btns"><button type="button" class="soul-btn" data-integrity="1" title="Raise Integrity by 1">+</button>`
    + `<button type="button" class="soul-btn is-five" data-integrity="5" title="Raise Integrity by 5">+5</button></span>` : "";
  const count = isGM ? `<span class="soul-count">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</span>` : "";
  if (dead) return `<div class="bmu-soul is-snuffed" aria-label="Integrity" style="--lamps:${lamps}">${down}<span class="lamps">${html}</span>${count}${up}</div>`;
  return `<div class="bmu-soul${neg ? " is-negative" : ""}${dead ? " is-snuffed" : ""}${dread ? " is-dread" : ""}" aria-label="Integrity"`
    + ` style="--lamps:${lamps};--grow:${grow};--wild:${wild};--speed:${speed}s;--lean:${lean}deg;--face-cycle:${faceCycle}s;${ghostColors(dread / 10)}">`
    + `${neg ? `<span class="ghostlight" aria-hidden="true"></span>` : ""}${down}<span class="lamps">${html}</span>${count}${up}</div>`;
}

/* A white mourning cloth draped over the top of a dead character's card.
   Its outline is pre-computed as looping keyframes: a ripple runs along the hem and the cloth billows to the right. */
const SHROUD_FRAMES = (() => {
  const N = 32, f = n => n.toFixed(2);
  const frames = { cloth: [], hem: [], fold: [] };
  for (let i = 0; i <= N; i++) {
    const ph = (i % N) / N * Math.PI * 2;
    // sideways billow, growing toward the bottom, plus a gentle breath
    const sway = y => (y / 100) ** 1.6 * (2.2 + 1.6 * Math.sin(ph) + 0.8 * Math.sin(2 * ph + y * 0.05));
    const hemY = x => 89.5 + 3.6 * Math.sin(x * 0.19 - ph) + 1.6 * Math.sin(x * 0.07 + 2 * ph + 1) + (x > 50 ? (x - 50) * 0.02 * Math.sin(ph) : 0);
    const pts = [];
    for (let k = 0; k <= 20; k++) { const x = -1 + k * 5.1; pts.push([x + sway(hemY(x)), hemY(x)]); }
    // smooth curve through the hem points (left → right)
    let hem = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let k = 1; k < pts.length - 1; k++) {
      const [x, y] = pts[k], [nx, ny] = pts[k + 1];
      hem += ` Q${f(x)},${f(y)} ${f((x + nx) / 2)},${f((y + ny) / 2)}`;
    }
    const last = pts[pts.length - 1];
    hem += ` L${f(last[0])},${f(last[1])}`;
    const side = (x0, y) => f(x0 + sway(y));
    const right = `C${side(103, 30)},30 ${side(102.5, 60)},60 ${f(last[0])},${f(last[1])}`;
    // closed cloth: top edge, right side down, hem back right→left, left side up
    const rev = [...pts].reverse();
    let back = `L${f(rev[0][0])},${f(rev[0][1])}`;
    for (let k = 1; k < rev.length - 1; k++) {
      const [x, y] = rev[k], [nx, ny] = rev[k + 1];
      back += ` Q${f(x)},${f(y)} ${f((x + nx) / 2)},${f((y + ny) / 2)}`;
    }
    back += ` L${f(rev[rev.length - 1][0])},${f(rev[rev.length - 1][1])}`;
    const left = `C${side(-2.5, 60)},60 ${side(-3, 30)},30 -3,0`;
    frames.cloth.push(`M-3,0 H103 ${right} ${back} ${left} Z`);
    frames.hem.push(hem);
    frames.fold.push([17, 38, 62, 83].map((x, k) => {
      const y1 = hemY(x) - 2;
      return `M${x},2 C${side(x + (k % 2 ? .8 : -.8), 30)},30 ${side(x, 60)},60 ${side(x, y1)},${f(y1)}`;
    }).join(" "));
  }
  return frames;
})();

function shroudSvg(animate) {
  const part = (cls, key, extra = "") => {
    const vals = SHROUD_FRAMES[key];
    // linear between closely spaced keyframes: one continuous motion, no pause at each frame
    const anim = animate ? `<animate attributeName="d" dur="5s" repeatCount="indefinite" calcMode="linear" values="${vals.join(";")}"/>` : "";
    return `<path class="${cls}" d="${vals[0]}"${extra}>${anim}</path>`;
  };
  return `<span class="bmu-shroud" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
  <defs>
    <linearGradient id="bmu-shroud-folds" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".08" stop-color="#dfe3e1" stop-opacity="1"/>
      <stop offset=".17" stop-color="#fff" stop-opacity="1"/><stop offset=".27" stop-color="#c9cfcc" stop-opacity="1"/>
      <stop offset=".38" stop-color="#fff" stop-opacity="1"/><stop offset=".5" stop-color="#d9dedb" stop-opacity="1"/>
      <stop offset=".61" stop-color="#fff" stop-opacity="1"/><stop offset=".72" stop-color="#c6ccc9" stop-opacity="1"/>
      <stop offset=".84" stop-color="#fff" stop-opacity="1"/><stop offset=".93" stop-color="#d8dddb" stop-opacity="1"/>
      <stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>
    <linearGradient id="bmu-shroud-fall" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".6" stop-color="#fff" stop-opacity=".96"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
    <mask id="bmu-shroud-mask" maskUnits="userSpaceOnUse" x="-10" y="-5" width="120" height="115"><rect x="-10" y="-5" width="120" height="115" fill="url(#bmu-shroud-fall)"/></mask>
  </defs>
  ${part("cloth", "cloth", ` mask="url(#bmu-shroud-mask)" fill="url(#bmu-shroud-folds)"`)}
  ${part("fold", "fold")}
  ${part("hem", "hem")}
</svg></span>`;
}

/* Corruption: the player's colour is pulled toward the ghost-fire green as Integrity falls.
   gl 1 … 14 → a little … nearly all green (a trace of the player's own colour always remains). */
function corrupt(hex, gl, hollow) {
  const t = Math.min(0.88, Math.pow(gl / 14, 0.85) * 0.88);
  const ghost = GHOST_TEAL.glow.map((v, k) => v + (GHOST_GREEN.glow[k] - v) * (hollow / 10));
  const rgb = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
  return "#" + rgb.map((v, k) => Math.round(v + (ghost[k] - v) * t).toString(16).padStart(2, "0")).join("");
}

function card(m, i, o) {
  const state = m.state ?? "alive";
  const img = m.baked || m.img || `${o.assetBase}/silhouette.svg`;
  const presence = m.online ? "is-online" : "is-offline";
  const player = o.showPlayers && m.player ? `<p class="bmu-player">Played by ${esc(m.player)}</p>` : "";
  const meta = m.meta ? `<p class="bmu-meta"><span>${esc(m.meta)}</span></p>` : "";
  const crest = CRESTS[m.crest] ? m.crest : "gable";
  const dead = state === "fallen";
  const mark = MARKS[state] && !dead
    ? `<span class="bmu-smear" aria-hidden="true"></span><span class="bmu-mark">${MARKS[state]}</span>` : "";
  const shroud = dead ? shroudSvg(!!m.online && !o.lite) : "";
  const hollow = Number.isFinite(m.integrity) ? Math.min(Math.max(-Math.trunc(m.integrity) - 5, 0), 10) : 0;
  const gl = Number.isFinite(m.integrity) && !dead ? Math.min(Math.max(-Math.trunc(m.integrity), 0), 15) : 0;   // ghost-light 0 … 15
  const baseColor = /^#[0-9a-f]{6}$/i.test(m.color ?? "") ? m.color : null;
  // the dead keep only one colour: the ghost-fire green their accent was corrupted to
  const color = dead ? corrupt(baseColor ?? "#d9902f", 14, 10) : gl ? corrupt(baseColor ?? "#d9902f", gl, hollow) : baseColor;
  const symbol = validSymbol(m.symbol) ? m.symbol : "borjgali";
  return `
  <article class="bmu-card ${presence} is-${state} bmu-crest-${crest}${color ? " has-pc" : ""}${hollow ? " is-hollow" : ""}${gl ? " is-ghostlit" : ""}${m.img ? "" : " is-placeholder"}${m.baked ? " is-baked" : ""}"
           data-actor-id="${esc(m.id)}" tabindex="0"
           style="--i:${i};--tilt:${tiltFor(m.id)}deg${color ? `;--pc:${color}` : ""};--sym:url('${o.assetBase}/symbols/${symbol}.svg');--wx:${hashPct(m.id, 7)}%;--wy:${hashPct(m.id, 13)}%;--st:${((hashPct(m.id, 29) - 50) / 33).toFixed(2)}deg;--depth:${hollow};--gl:${gl};${ghostColors(hollow / 10)}"
           aria-label="${esc(m.name)}${m.online ? " (online)" : ""}">
    <span class="bmu-aura" aria-hidden="true"></span>
    <span class="bmu-crest" aria-hidden="true">${crestSvg({
      crest, uid: `${String(m.id).replace(/[^a-z0-9]/gi, "")}${i}`, wx: hashPct(m.id, 7),
      symbolUrl: `${o.assetBase}/symbols/${symbol}.svg`, woodUrl: `${o.assetBase}/wood-card.webp`,
      coinUrl: `${o.assetBase}/coin-gold.webp`, metalUrl: `${o.assetBase}/metal-gold.webp`, cracked: dead
    })}</span>
    <div class="bmu-portrait"><div class="bmu-sheet"><div class="bmu-paper"><img class="bmu-face" src="${esc(img)}" alt="" draggable="false"><span class="bmu-seal" aria-hidden="true"><i></i></span><span class="bmu-uplight" aria-hidden="true"></span>${mark}</div></div></div>
    ${shroud}
    ${soulRow(m.integrity, o.isGM, hashPct(m.id, 41), !!m.online && !o.lite, dead)}
    <span class="bmu-band" aria-hidden="true"><i></i><b class="cap l"></b><b class="cap r"></b></span>
    <div class="bmu-plate"><span class="bmu-engrave" aria-hidden="true"></span>
      <h2 class="bmu-name"><span>${esc(m.name)}</span></h2>
      ${player}
    </div>
    ${o.cords ? cordsSvg(i, o.assetBase, `${String(m.id).replace(/[^a-z0-9]/gi, "")}${i}`, !!m.online && !o.lite, dead) : ""}
    <span class="bmu-haze" aria-hidden="true"></span>
  </article>`;
}

/**
 * @param {object} o
 * @param {string} o.title
 * @param {Array<{id,name,img,player,meta,state,online}>} o.cast
 * @param {boolean} o.showPlayers
 * @param {string} o.assetBase   Folder holding the module's art
 * @param {string} [o.background] Optional image/video shown under the mist
 *   Each cast member may carry .crest (CRESTS key), .symbol (SYMBOLS key) and .color (#rrggbb player colour).
 */
export const CRESTS = {
  gable: "Church Gable",
  prasat: "Prasat Spire",
  arch: "Rosette Arch",
  svan: "Svan Battlement",
  eaves: "Upswept Eaves",
  twin: "Twin Peaks",
  crown: "Three-Point Crown"
};

export const SYMBOLS = {
  borjgali: "Borjgali Sun",
  lotus: "Lotus",
  stag: "Colchian Stag",
  ram: "Ram Horns",
  naga: "Naga Hood",
  vine: "Grapevine",
  tree: "Tree of Life",
  knot: "Solomon's Knot",
  triskele: "Mist Triskele"
};

/** One symbol per D&D 5e class (keyed by the class item's identifier). */
export const CLASS_SYMBOLS = {
  barbarian: "Axe", bard: "Lyre", cleric: "Sun", druid: "Oak Leaf", fighter: "Crossed Swords",
  monk: "Lotus", paladin: "Shield", ranger: "Bow", rogue: "Dagger", sorcerer: "Flame",
  warlock: "Eye", wizard: "Spellbook", artificer: "Gear"
};
const validSymbol = k => !!SYMBOLS[k] || (k?.startsWith("class-") && !!CLASS_SYMBOLS[k.slice(6)]);

export function buildOverlay(o) {
  const cast = o.cast ?? [];
  const cards = cast.length
    ? cast.map((m, i) => card(m, i, o)).join("")
    : `<p class="bmu-empty">The mist is empty. Create a Character actor and it will step out of the fog here.</p>`;
  const isVideo = /\.(webm|mp4|m4v|ogv)$/i.test(o.background || "");
  const isDefault = /mist-loop\.mp4$/.test(o.background || "");
  const bg = o.background
    ? (o.lite && isDefault
      ? `<img class="bmu-bg" src="${esc(o.assetBase)}/mist-still.webp" alt="" draggable="false">`
      : isVideo
      ? (o.lite
        ? `<video class="bmu-bg" src="${esc(o.background)}" muted playsinline preload="auto"></video>`   // first frame only
        : `<video class="bmu-bg" src="${esc(o.background)}" autoplay loop muted playsinline></video>`)
      : `<img class="bmu-bg" src="${esc(o.background)}" alt="" draggable="false">`)
    : "";
  return {
    className: [
      "bmu-landing",
      o.background ? "bmu-has-bg" : "",
      isDefault ? "bmu-bg-default" : "",
      o.lite ? "bmu-lite" : "",
      `bmu-finish-${o.finish === "none" ? "none" : "paper"}`,
      `bmu-engrave-${["flourish", "rule", "vine", "knot", "none"].includes(o.engraving) ? o.engraving : "flourish"}`
    ].join(" "),
    backHtml: `
    <div class="bmu-mist" aria-hidden="true">${bg}<i class="f1"></i><i class="f2"></i><i class="f3"></i><i class="f4"></i></div>`,
    frontHtml: `
    <div class="bmu-stage">
    <header class="bmu-title">
      <span class="bmu-title-glow" aria-hidden="true">${esc(o.title)}</span>
      <h1 data-text="${esc(o.title)}">${esc(o.title)}</h1>
      <div class="bmu-flourish" aria-hidden="true"><span></span><b></b><em></em><b></b><span></span></div>
    </header>
    <section class="bmu-cast" style="--n:${Math.max(cast.length, 1)}">${cards}</section>
    </div>`,
    get html() { return this.backHtml + this.frontHtml; }
  };
}
