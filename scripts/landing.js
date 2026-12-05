/**
 * By Mist Undone — Landing Page
 * Shows drifting mist plus a live cast of Character actors on any scene flagged as a landing scene.
 */
import { buildOverlay, CRESTS, SYMBOLS, CLASS_SYMBOLS } from "./render.js";
import { bakedFor, requestBake } from "./bake.js";
import "./lite-prompt.js";

const MOD = "by-mist-undone-landing";
const FLAG = "landing";
const ASSETS = `modules/${MOD}/assets`;

/* -------------------------------------------- */
/*  Settings                                    */
/* -------------------------------------------- */

Hooks.once("init", () => {
  const rerender = () => refresh();
  game.settings.register(MOD, "castSource", {
    name: "Who appears in the cast",
    hint: "Player characters = Character actors owned by (or assigned to) a non-GM player.",
    scope: "world", config: true, type: String, default: "players", onChange: rerender,
    choices: {
      players: "Player characters",
      all: "Every Character actor",
      folder: "Every actor in the folder named below"
    }
  });
  game.settings.register(MOD, "castFolder", {
    name: "Cast folder name", hint: "Used only when the cast source is set to a folder.",
    scope: "world", config: true, type: String, default: "Cast", onChange: rerender
  });
  game.settings.register(MOD, "showPlayers", {
    name: "Show player names", scope: "world", config: true, type: Boolean, default: true, onChange: rerender
  });
  game.settings.register(MOD, "title", {
    name: "Title", scope: "world", config: true, type: String, default: "By Mist Undone", onChange: rerender
  });
  game.settings.register(MOD, "background", {
    name: "Background", hint: "Defaults to the looping mist video. Pick any image or video, or clear it for the built-in drifting fog.",
    scope: "world", config: true, type: String, filePicker: "imagevideo",
    default: `${ASSETS}/mist-loop.mp4`, onChange: rerender
  });
  game.settings.register(MOD, "crest", {
    name: "Card top",
    hint: "Random gives every character their own carved top (kept between sessions). GM: right-click a card to re-roll it.",
    scope: "world", config: true, type: String, default: "random", onChange: rerender,
    choices: { random: "Random per character", ...CRESTS }
  });
  game.settings.register(MOD, "coinSymbol", {   // new key: older worlds may have "random" saved under "symbol"
    name: "Card symbol",
    hint: "Class: the coin shows the character's class (their highest-level class if multiclassed). Characters without a class get a random motif.",
    scope: "world", config: true, type: String, default: "class", onChange: rerender,
    choices: { class: "Match the character's class", random: "Random motif per character", ...SYMBOLS }
  });
  game.settings.register(MOD, "finish", {
    name: "Portrait finish",
    hint: "Ink on paper turns each portrait into black-and-white ink on warm beige-yellow paper. Default shows the art exactly as uploaded.",
    scope: "world", config: true, type: String, default: "paper", onChange: rerender,
    choices: { paper: "Ink on beige paper", none: "Default (original art)" }
  });
  game.settings.register(MOD, "engraving", {
    name: "Nameplate engraving", hint: "Ornament engraved into the gold nameplate around each name.",
    scope: "world", config: true, type: String, default: "flourish", onChange: rerender,
    choices: {
      flourish: "Corner flourishes",
      rule: "Double rule with lotus marks",
      vine: "Vine border",
      knot: "Knotwork border",
      none: "None"
    }
  });
  game.settings.register(MOD, "cords", {
    name: "Talisman cords", hint: "Silk cords with tassels hanging from each card, streaming to the right in the mist.",
    scope: "world", config: true, type: Boolean, default: true, onChange: rerender
  });
  game.settings.register(MOD, "reducedEffects", {
    name: "Reduced effects (for slower computers)",
    hint: "Only changes this computer. Freezes the landing page: still mist, steady flames and glows, nothing moving or reacting to the mouse. Use it if the landing page is slow or makes your laptop struggle.",
    scope: "client", config: true, type: Boolean, default: true, onChange: rerender
  });
  game.settings.register(MOD, "sceneCreated", {
    scope: "world", config: false, type: Boolean, default: false
  });
});

/* -------------------------------------------- */
/*  Setup                                       */
/* -------------------------------------------- */

Hooks.once("ready", async () => {
  const mod = game.modules.get(MOD);
  if (mod) mod.api = { refresh, toggleLanding, debug, trace, reroll, setIntegrity, getIntegrity: integrityFor };

  if (game.user.isGM && !game.settings.get(MOD, "sceneCreated")
      && !game.scenes.some(s => s.getFlag(MOD, FLAG))) {
    try {
      await Scene.implementation.create({
        name: "By Mist Undone — Landing",
        navigation: true,
        backgroundColor: "#000000",
        width: 1920, height: 1080, padding: 0,
        grid: { type: 0 },
        tokenVision: false,
        flags: { [MOD]: { [FLAG]: true } }
      });
      ui.notifications.info("By Mist Undone: created the Landing scene. Activate it to show your cast.");
    } catch (err) {
      console.error(`${MOD} | Could not create landing scene`, err);
    }
    await game.settings.set(MOD, "sceneCreated", true);
  }
  refresh();
});

/** Flag or unflag a scene as a landing page. */
async function toggleLanding(scene) {
  if (!scene) return;
  const on = !scene.getFlag(MOD, FLAG);
  await scene.setFlag(MOD, FLAG, on);
  ui.notifications.info(`${scene.name}: landing page ${on ? "on" : "off"}.`);
}

/* Right-click a scene in the Scenes sidebar → "Toggle Landing Page". */
function addContextOption(_app, options) {
  options.push({
    name: "Toggle Landing Page",
    icon: '<i class="fa-solid fa-torii-gate"></i>',
    condition: () => game.user.isGM,
    callback: li => {
      const el = li instanceof HTMLElement ? li : li?.[0];
      const id = el?.dataset?.entryId ?? el?.dataset?.documentId ?? el?.dataset?.sceneId;
      toggleLanding(game.scenes.get(id));
    }
  });
}
Hooks.on("getSceneContextOptions", addContextOption);          // v13+
Hooks.on("getSceneDirectoryEntryContext", addContextOption);   // older cores

/* -------------------------------------------- */
/*  Cast                                        */
/* -------------------------------------------- */

function isDefaultImg(src) {
  return !src || src.includes("mystery-man") || /^icons\/svg\//.test(src);
}

function playerUserFor(actor) {
  const players = game.users.filter(u => !u.isGM);
  return players.find(u => u.character?.id === actor.id)
    ?? players.find(u => actor.testUserPermission(u, "OWNER"))
    ?? null;
}

function playerFor(actor) {
  return playerUserFor(actor)?.name ?? "";
}

/** The player's chosen colour as #rrggbb (User#color is a Color object in v12+, a string before). */
function colorFor(actor) {
  const c = playerUserFor(actor)?.color;
  if (!c) return null;
  const hex = c.css ?? (typeof c === "number" ? `#${c.toString(16).padStart(6, "0")}` : String(c));
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex : null;
}

function classItems(actor) {
  return actor.items.filter(i => i.type === "class")
    .sort((a, b) => (b.system?.levels ?? 0) - (a.system?.levels ?? 0));
}

/** dnd5e class identifier ("wizard", "fighter" …) of the highest-level class. */
function primaryClassId(actor) {
  const c = classItems(actor)[0];
  if (!c) return null;
  const norm = v => String(v ?? "").toLowerCase().replace(/[^a-z]/g, "");
  // 1) the class's visible name ("Wizard"), so renaming a class item updates the symbol
  const name = norm(c.name);
  if (CLASS_SYMBOLS[name]) return name;
  // 2) a name that contains a class ("Blade Warlock", "Wizard (Homebrew)")
  const inName = Object.keys(CLASS_SYMBOLS).find(k => name.includes(k));
  if (inName) return inName;
  // 3) the dnd5e identifier set when the class was created
  const ident = norm(c.system?.identifier);
  return CLASS_SYMBOLS[ident] ? ident : null;
}

function metaFor(actor) {
  // e.g. "Druid 5" or "Fighter 3 · Wizard 2"
  return classItems(actor).map(c => `${c.name} ${c.system?.levels ?? ""}`.trim()).join(" · ");
}

function isOnline(actor) {
  return game.users.some(u => !u.isGM && u.active
    && (u.character?.id === actor.id || actor.testUserPermission(u, "OWNER")));
}

function stateFor(actor) {
  const attrs = actor.system?.attributes ?? {};
  const hp = attrs.hp;
  const dead = actor.statuses?.has?.("dead") || (attrs.death?.failure ?? 0) >= 3;
  if (dead) return "fallen";
  if (hp && hp.max > 0 && hp.value <= 0) return "dying";
  return "alive";
}

/* -------------------------------------------- */
/*  Per-character crest + symbol                */
/* -------------------------------------------- */

function hashOf(str) {
  let h = 2166136261;
  for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Math.abs(h);
}

/** Pick a key not yet used by anyone in the cast; fall back to any key once all are taken. */
function pickFree(keys, used, seed) {
  const start = hashOf(seed) % keys.length;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[(start + i) % keys.length];
    if (!used.has(k)) { used.add(k); return k; }
  }
  return keys[start];
}

let writingDesigns = false;

/** Give every actor a stored crest + symbol, unique within the cast. Only the GM writes. */
function designsFor(actors) {
  const crestKeys = Object.keys(CRESTS);
  const symKeys = Object.keys(SYMBOLS);
  const usedC = new Set(), usedS = new Set();
  const out = new Map();
  for (const a of actors) {
    const f = { ...(a.getFlag(MOD, "design") ?? {}) };
    if (f.crest in CRESTS) usedC.add(f.crest);
    if (f.symbol in SYMBOLS) usedS.add(f.symbol);
    out.set(a.id, f);
  }
  const updates = [];
  for (const a of actors) {
    const f = out.get(a.id);
    let changed = false;
    if (!(f.crest in CRESTS)) { f.crest = pickFree(crestKeys, usedC, `${a.id}:crest`); changed = true; }
    if (!(f.symbol in SYMBOLS)) { f.symbol = pickFree(symKeys, usedS, `${a.id}:symbol`); changed = true; }
    if (changed) updates.push({ _id: a.id, [`flags.${MOD}.design`]: { crest: f.crest, symbol: f.symbol } });
  }
  if (updates.length && game.user.isGM && !writingDesigns) {
    writingDesigns = true;
    Actor.implementation.updateDocuments(updates)
      .catch(err => console.warn(`${MOD} | Could not save card designs`, err))
      .finally(() => { writingDesigns = false; });
  }
  const fixedCrest = game.settings.get(MOD, "crest");
  const symMode = game.settings.get(MOD, "coinSymbol");
  for (const a of actors) {
    const f = out.get(a.id);
    if (fixedCrest in CRESTS) f.crest = fixedCrest;
    if (symMode in SYMBOLS) f.symbol = symMode;
    else if (symMode === "class") {
      const cls = primaryClassId(a);
      if (cls) f.symbol = `class-${cls}`;
    }
  }
  return out;
}

/** GM: give one character a fresh crest + symbol nobody else is using. */
async function reroll(actor) {
  const cast = getCastActors().filter(a => a.id !== actor.id);
  const mine = actor.getFlag(MOD, "design") ?? {};
  const usedC = new Set([mine.crest, ...cast.map(a => a.getFlag(MOD, "design")?.crest)]);
  const usedS = new Set([mine.symbol, ...cast.map(a => a.getFlag(MOD, "design")?.symbol)]);
  const seed = `${actor.id}:${Date.now()}`;
  await actor.setFlag(MOD, "design", {
    crest: pickFree(Object.keys(CRESTS), usedC, `${seed}:c`),
    symbol: pickFree(Object.keys(SYMBOLS), usedS, `${seed}:s`)
  });
}

function getCastActors() {
  const source = game.settings.get(MOD, "castSource");
  let actors;
  if (source === "folder") {
    const name = game.settings.get(MOD, "castFolder").trim().toLowerCase();
    actors = game.actors.filter(a => a.folder?.name?.trim().toLowerCase() === name);
  } else {
    actors = game.actors.filter(a => a.type === "character");
    if (source === "players") {
      const players = game.users.filter(u => !u.isGM);
      actors = actors.filter(a => players.some(u => u.character?.id === a.id || a.testUserPermission(u, "OWNER")));
    }
  }
  actors.sort((a, b) => (a.sort - b.sort) || a.name.localeCompare(b.name));
  return actors;
}

/* -------------------------------------------- */
/*  Integrity                                   */
/* -------------------------------------------- */

const INTEGRITY_START = 5;

function integrityFor(actor) {
  const v = actor.getFlag(MOD, "integrity");
  return Number.isFinite(v) ? Math.max(-INTEGRITY_FLOOR, Math.min(INTEGRITY_CAP, v)) : INTEGRITY_START;
}

const INTEGRITY_FLOOR = 15;   // lowest is −15; reaching it marks the character Dead
const INTEGRITY_CAP = 99;     // highest is +99 (lamps show at most 5; the rest is GM-only bookkeeping)

function isDead(actor) { return !!actor?.statuses?.has("dead"); }

async function markDead(actor, dead) {
  if (isDead(actor) === dead) return;
  try { await actor.toggleStatusEffect("dead", { active: dead, overlay: true }); }
  catch (err) { console.warn(`${MOD} | Could not ${dead ? "mark" : "unmark"} ${actor.name} as dead`, err); }
}

/** GM only: set a character's Integrity. It stays between −15 and +99.
    Reaching −15 marks the character Dead; pressing + from there removes Dead and goes back to −14. */
async function setIntegrity(actor, value) {
  if (!game.user.isGM || !actor) return;
  const v = Math.max(-INTEGRITY_FLOOR, Math.min(INTEGRITY_CAP, Math.trunc(Number(value) || 0)));
  const current = integrityFor(actor);
  if (v <= -INTEGRITY_FLOOR) {
    if (current !== v) await actor.setFlag(MOD, "integrity", v);
    return markDead(actor, true);
  }
  if (current <= -INTEGRITY_FLOOR && v > current) await markDead(actor, false);
  if (current !== v) await actor.setFlag(MOD, "integrity", v);
}

/* Paper-fibre tile size relative to the portrait (background-size: card width × .9). Measured from the page. */
let fibreRatio = 1.1;
function measureFibreRatio(front) {
  const card = front?.querySelector(".bmu-card"), paper = card?.querySelector(".bmu-paper");
  if (card?.offsetWidth && paper?.offsetWidth) fibreRatio = Math.round(card.offsetWidth * .9 / paper.offsetWidth * 20) / 20;
}

/** Start baking any ink-on-paper portraits that aren't ready yet; re-render when they are. */
function bakePortraits(cast) {
  if (game.settings.get(MOD, "finish") !== "paper") return;
  const tex = `${ASSETS}/tex-paper.webp`;
  for (const m of cast) {
    if (m.img && bakedFor(m.img, fibreRatio) === undefined) requestBake(m.img, fibreRatio, tex).then(fresh => { if (fresh) refresh(); });
  }
}

function getCast() {
  const actors = getCastActors();
  const designs = designsFor(actors);
  const paper = game.settings.get(MOD, "finish") === "paper";
  return actors.map(a => ({
    baked: paper && !isDefaultImg(a.img) ? (bakedFor(a.img, fibreRatio) ?? null) : null,
    crest: designs.get(a.id)?.crest,
    symbol: designs.get(a.id)?.symbol,
    id: a.id,
    name: a.name,
    img: isDefaultImg(a.img) ? null : a.img,
    player: playerFor(a),
    integrity: integrityFor(a),
    color: colorFor(a),
    meta: metaFor(a),
    state: stateFor(a),
    online: isOnline(a)
  }));
}

/* -------------------------------------------- */
/*  Overlay                                     */
/* -------------------------------------------- */

let lastError = null;

function zOf(node) {
  if (!node) return null;
  const v = parseInt(getComputedStyle(node).zIndex, 10);
  return Number.isFinite(v) ? v : 0;
}

/** Keep the overlay above the canvas and below Foundry's UI, whatever z-indexes the core uses. */
function placeOverlay(el) {
  const board = document.getElementById("board");
  const ui = document.getElementById("interface");
  if (ui?.parentElement) {
    // Moving an element restarts every animation inside it, so only move it if it isn't already before the UI.
    const before = el.isConnected && el.parentElement === ui.parentElement
      && (el.compareDocumentPosition(ui) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!before) ui.parentElement.insertBefore(el, ui);
  } else if (!el.isConnected) {
    document.body.appendChild(el);
  }
  const bz = zOf(board) ?? 0;
  const uz = zOf(ui);
  // One above the canvas, but never above the UI layer (same z + earlier in the DOM = UI on top).
  el.style.zIndex = String(uz === null ? bz + 1 : Math.min(bz + 1, uz));
}

function overlayEl() {
  let el = document.getElementById("bmu-landing");
  if (!el) {
    el = document.createElement("div");
    el.id = "bmu-landing";
  }
  placeOverlay(el);
  return el;
}

/**
 * The title and cast live on their own layer just above Foundry's interface (so clicks always reach
 * the cards), but below application windows, so a sheet opened from a card appears on top.
 */
function frontEl() {
  let el = document.getElementById("bmu-landing-front");
  if (!el) {
    el = document.createElement("div");
    el.id = "bmu-landing-front";
    el.addEventListener("click", onClick);
    el.addEventListener("keydown", ev => { if (ev.key === "Enter") onClick(ev); });
    el.addEventListener("contextmenu", ev => {
      const cardEl = ev.target.closest(".bmu-card");
      if (!cardEl || !game.user.isGM) return;
      ev.preventDefault();
      const actor = game.actors.get(cardEl.dataset.actorId);
      if (actor) reroll(actor);
    });
  }
  const ui = document.getElementById("interface");
  if (ui?.parentElement) {
    const after = el.isConnected && el.parentElement === ui.parentElement
      && (ui.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!after) ui.parentElement.insertBefore(el, ui.nextSibling);
    // Same stacking level as the interface but later in the page, so it paints just above it.
    // Application windows (sheets) sit on higher levels, so an opened sheet still appears on top.
    el.style.zIndex = String(Math.max(zOf(ui) ?? 0, 0));
  } else if (!el.isConnected) {
    document.body.appendChild(el);
    el.style.zIndex = "31";
  }
  return el;
}

/** Keep every character name on one line: shrink long names until they fit the nameplate. */
function fitNames(root = document.getElementById("bmu-landing-front")) {
  if (!root) return;
  for (const el of root.querySelectorAll(".bmu-name, .bmu-meta")) {
    const text = el.firstElementChild;
    if (!text) continue;
    // already fitted for this text at this width: leave it alone (re-fitting repaints every card)
    const key = `${text.textContent}|${el.clientWidth}|${document.fonts?.status ?? ""}`;
    if (el.dataset.fit === key) continue;
    el.dataset.fit = key;
    el.style.fontSize = "";                       // back to the full size from CSS
    const cs = getComputedStyle(el);
    const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const need = text.offsetWidth;
    if (avail > 0 && need > avail) {
      el.style.fontSize = `${Math.max(5, parseFloat(cs.fontSize) * (avail / need) * 0.97)}px`;
    }
  }
}

/** Measure the open area between the left toolbar and the right sidebar. */
function measureStage(el = document.getElementById("bmu-landing-front")) {
  if (!el) return;
  const vis = r => r && r.width > 0 && r.height > 0;
  const controls = document.querySelector("#scene-controls")?.getBoundingClientRect();
  const sidebar = document.querySelector("#sidebar")?.getBoundingClientRect();
  const left = vis(controls) ? Math.max(0, controls.right + 8) : 0;
  const right = vis(sidebar) ? Math.max(0, window.innerWidth - sidebar.left + 8) : 0;
  // only touch the page when the open area actually changed; rewriting identical values still
  // makes the browser redraw every card and its glow
  const set = (k, v) => { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); };
  set("--bmu-left", `${left}px`);
  set("--bmu-right", `${right}px`);
  set("--bmu-stage-w", `${Math.max(320, window.innerWidth - left - right)}px`);
  fitNames(el);
}

let stageObserver = null;
function watchStage(el) {
  measureStage(el);
  if (stageObserver) return;
  stageObserver = new ResizeObserver(() => measureStage());
  for (const sel of ["#sidebar", "#scene-controls", "body"]) {
    const node = document.querySelector(sel);
    if (node) stageObserver.observe(node);
  }
  window.addEventListener("resize", () => measureStage());
  // Sidebar collapse/expand animates; re-measure once it settles.
  for (const hook of ["collapseSidebar", "changeSidebarTab", "renderSidebar"]) {
    Hooks.on(hook, () => { measureStage(); setTimeout(() => measureStage(), 350); });
  }
}

/**
 * Make sure the background video is actually playing (moving or recreating a <video> can leave it paused,
 * and some setups block autoplay unless the video is explicitly muted). If the file can't be loaded,
 * fall back to the built-in drifting fog instead of a black screen.
 */
function startBackground(root) {
  const v = root?.querySelector("video.bmu-bg");
  if (!v) return;
  const lite = () => root.classList.contains("bmu-lite");
  if (lite()) {   // reduced effects: show a still frame, never play
    v.addEventListener("error", () => { root.classList.remove("bmu-has-bg"); v.remove(); }, { once: true });
    v.pause();
    return;
  }
  v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
  const useFog = () => {
    root.classList.remove("bmu-has-bg");
    v.remove();
    console.warn(`${MOD} | Background video could not be played (${v.getAttribute("src")}). Showing the built-in fog instead.`);
  };
  if (!v.dataset.bmuWired) {
    v.dataset.bmuWired = "1";
    v.addEventListener("error", useFog, { once: true });
    // resume if the browser pauses it (tab switches, DOM moves)
    v.addEventListener("pause", () => { if (v.isConnected && !document.hidden && !lite()) v.play().catch(() => {}); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && v.isConnected && !lite()) v.play().catch(() => {}); });
  }
  if (v.paused) v.play().catch(err => console.warn(`${MOD} | Background video autoplay was blocked`, err));
}

/** Console helper: game.modules.get("by-mist-undone-landing").api.trace()
    Records for 15 seconds what changes on the page (renders, moved layers, restarted animations, class changes),
    then prints a short report. Use it while reproducing a glitch. */
function trace(seconds = 15) {
  const log = [], t0 = performance.now();
  const note = (what, detail = "") => log.push(`${((performance.now() - t0) / 1000).toFixed(2)}s  ${what}${detail ? "  " + detail : ""}`);
  const back = document.getElementById("bmu-landing"), front = document.getElementById("bmu-landing-front");
  const mo = new MutationObserver(recs => {
    for (const r of recs) {
      const tgt = r.target.id ? `#${r.target.id}` : r.target.tagName?.toLowerCase();
      if (r.type === "attributes") note(`attribute ${r.attributeName} changed on ${tgt}`, String(r.target.getAttribute(r.attributeName) ?? "").slice(0, 80));
      else {
        for (const n of r.addedNodes) if (n.nodeType === 1) note(`added to ${tgt}`, n.id ? `#${n.id}` : `${n.tagName.toLowerCase()}.${[...n.classList].join(".")}`);
        for (const n of r.removedNodes) if (n.nodeType === 1) note(`removed from ${tgt}`, n.id ? `#${n.id}` : `${n.tagName.toLowerCase()}.${[...n.classList].join(".")}`);
      }
    }
  });
  mo.observe(document.body, { childList: true, attributes: true, attributeFilter: ["class", "style"] });
  for (const id of ["interface", "board"]) { const e = document.getElementById(id); if (e) mo.observe(e, { attributes: true, attributeFilter: ["class", "style"] }); }
  for (const e of [back, front]) if (e) mo.observe(e, { attributes: true, attributeFilter: ["class", "style"] });
  const onAnim = ev => note(`animation started`, `${ev.animationName} on ${ev.target.className?.baseVal ?? ev.target.className}`.slice(0, 90));
  for (const e of [back, front]) e?.addEventListener("animationstart", onAnim, true);
  Hooks.on("updateUser", () => note("hook updateUser"));
  Hooks.on("updateActor", () => note("hook updateActor"));
  const v = back?.querySelector("video");
  const onVid = ev => note(`video ${ev.type}`);
  for (const t of ["pause", "play", "seeking", "waiting"]) v?.addEventListener(t, onVid);
  console.log(`${MOD} | Tracing for ${seconds}s. Reproduce the glitch now.`);
  setTimeout(() => {
    mo.disconnect();
    for (const e of [back, front]) e?.removeEventListener("animationstart", onAnim, true);
    for (const t of ["pause", "play", "seeking", "waiting"]) v?.removeEventListener(t, onVid);
    console.log(`${MOD} | Trace report (copy this):\n` + (log.length ? log.join("\n") : "nothing changed"));
  }, seconds * 1000);
  return "tracing…";
}

/** Console helper: game.modules.get("by-mist-undone-landing").api.debug() */
function debug() {
  const el = document.getElementById("bmu-landing");
  const info = {
    scene: canvas?.scene?.name ?? null,
    sceneIsLanding: !!canvas?.scene?.getFlag(MOD, FLAG),
    coinSymbolSetting: game.settings.get(MOD, "coinSymbol"),
    backgroundSetting: game.settings.get(MOD, "background") || "(empty: built-in fog)",
    backgroundVideo: (() => { const v = document.querySelector("#bmu-landing video.bmu-bg");
      return v ? `${v.paused ? "PAUSED" : "playing"} · t=${v.currentTime.toFixed(1)}s · ready=${v.readyState} · error=${v.error?.code ?? "none"}` : "no video element"; })(),
    fogLayers: document.querySelectorAll("#bmu-landing .bmu-mist i").length,
    gameCanvasPaused: canvasPaused,
    reducedEffects: game.settings.get(MOD, "reducedEffects"),
    overlayInPage: !!el,
    overlayHidden: el?.classList.contains("bmu-hidden") ?? null,
    overlayZ: el?.style.zIndex ?? null,
    castLayerZ: document.getElementById("bmu-landing-front")?.style.zIndex ?? null,
    canvasZ: zOf(document.getElementById("board")),
    uiZ: zOf(document.getElementById("interface")),
    classes: (() => { try { return getCastActors().map(a => `${a.name}: ${classItems(a).map(c => `${c.name} [${c.system?.identifier ?? "-"}] lvl ${c.system?.levels ?? "?"}`).join(", ") || "no class"} → ${primaryClassId(a) ?? "random motif"}`); } catch (e) { return `error: ${e.message}`; } })(),
    castCount: (() => { try { return getCast().length; } catch (e) { return `error: ${e.message}`; } })(),
    lastError: lastError ? String(lastError?.stack ?? lastError) : null
  };
  console.table(info);
  return info;
}

/* The game canvas is hidden behind the landing page but would keep redrawing every frame.
   Pause its render loop while the landing page is up, and resume it when you go to another scene. */
let canvasPaused = false;
function pauseCanvas(pause) {
  try {
    const ticker = canvas?.app?.ticker;
    if (!ticker) return;
    if (pause && ticker.started) { ticker.stop(); canvasPaused = true; }
    else if (!pause && canvasPaused) { ticker.start(); canvasPaused = false; }
  } catch (err) { console.warn(`${MOD} | Could not ${pause ? "pause" : "resume"} the canvas`, err); }
}

/* -------------------------------------------- */
/*  Smooth updates                              */
/* -------------------------------------------- */

/** Swap in only the cards (and title) whose markup changed; leave everything else untouched. */
function patchFront(front, html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  const nStage = tpl.content.querySelector(".bmu-stage");
  const oStage = front.querySelector(".bmu-stage");
  const stamp = root => root?.querySelectorAll(".bmu-title, .bmu-card").forEach(n => { n.dataset.src = n.outerHTML; });
  stamp(nStage);
  if (!oStage || !nStage) { front.replaceChildren(...tpl.content.childNodes); return; }

  const oTitle = oStage.querySelector(".bmu-title"), nTitle = nStage.querySelector(".bmu-title");
  if (oTitle && nTitle && oTitle.dataset.src !== nTitle.dataset.src) oTitle.replaceWith(nTitle);

  const oCast = oStage.querySelector(".bmu-cast"), nCast = nStage.querySelector(".bmu-cast");
  if (!oCast || !nCast) { front.replaceChildren(...tpl.content.childNodes); return; }
  if (oCast.getAttribute("style") !== nCast.getAttribute("style")) oCast.setAttribute("style", nCast.getAttribute("style"));
  const ids = c => [...c.children].map(n => n.dataset.actorId ?? n.outerHTML).join("|");
  if (ids(oCast) !== ids(nCast)) {                          // cast added, removed or reordered
    oCast.replaceChildren(...nCast.childNodes);
    return;
  }
  [...nCast.children].forEach((n, k) => {
    const o = oCast.children[k];
    if (o && o.dataset.src !== n.dataset.src) o.replaceWith(n);
  });
}

/** Tie every looping animation to one shared clock, so anything rebuilt picks up exactly where it was. */
function syncAnimations(root) {
  if (!root) return;
  const now = (document.timeline?.currentTime ?? performance.now()) / 1000;
  for (const a of root.getAnimations?.({ subtree: true }) ?? []) {
    if (!a.animationName || a.animationName === "bmu-rise" || a.startTime === 0) continue;   // CSS animations only, never hover transitions
    try { a.startTime = 0; } catch {}
  }
  root.querySelectorAll("svg").forEach(svg => {
    if (!svg.querySelector("animate")) return;
    try { if (Math.abs(svg.getCurrentTime() - now) > 0.05) svg.setCurrentTime(now); } catch {}
  });
}

/* If anything (Foundry, a window closing, the tab waking up) moves or re-shows the landing layers,
   their animations restart. Catch that and put them back in step with the shared clock. */
let resyncQueued = false;
function resyncSoon() {
  if (resyncQueued) return;
  resyncQueued = true;
  requestAnimationFrame(() => {
    resyncQueued = false;
    syncAnimations(document.getElementById("bmu-landing"));
    syncAnimations(document.getElementById("bmu-landing-front"));
  });
}
let layerWatcher = null;
function watchLayers(...els) {
  if (layerWatcher) return;
  layerWatcher = new MutationObserver(records => {
    for (const r of records) {
      for (const n of r.addedNodes) if (els.includes(n)) { syncAnimations(n); return resyncSoon(); }   // now, before the next paint
    }
  });
  const parents = new Set(els.map(e => e.parentElement).filter(Boolean));
  for (const p of parents) layerWatcher.observe(p, { childList: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) resyncSoon(); });
  window.addEventListener("focus", resyncSoon);
  // the CSS clock can also be thrown off when an animation is cancelled and recreated by a style change
  for (const e of els) e.addEventListener("animationstart", resyncSoon, true);
}

function render() {
  try {
    lastError = null;
    renderInner();
  } catch (err) {
    lastError = err;
    console.error(`${MOD} | Landing page failed to render`, err);
    ui.notifications?.error("By Mist Undone landing page hit an error. Press F12 and check the console.");
  }
}

function renderInner() {
  const scene = canvas?.scene;
  const active = !!scene?.getFlag(MOD, FLAG);
  const existing = document.getElementById("bmu-landing");
  if (!active) {
    existing?.classList.add("bmu-hidden");
    if (existing) delete existing.dataset.rendered;
    document.getElementById("bmu-landing-front")?.classList.add("bmu-hidden");
    pauseCanvas(false);
    document.body.classList.remove("bmu-landing-active");
    return;
  }
  const el = overlayEl();
  const castNow = getCast();
  const { className, backHtml, frontHtml } = buildOverlay({
    title: game.settings.get(MOD, "title"),
    showPlayers: game.settings.get(MOD, "showPlayers"),
    crest: game.settings.get(MOD, "crest"),
    finish: game.settings.get(MOD, "finish"),
    cords: game.settings.get(MOD, "cords"),
    engraving: game.settings.get(MOD, "engraving"),
    background: game.settings.get(MOD, "background"),
    // absolute URL so asset links inside CSS variables resolve the same everywhere
    assetBase: new URL(ASSETS, document.baseURI).href.replace(/\/$/, ""),
    isGM: game.user.isGM,
    lite: !!game.settings.get(MOD, "reducedEffects"),
    cast: castNow
  });
  // Keep the playing background video across re-renders so the loop doesn't restart.
  const front = frontEl();
  const oldBg = el.querySelector(".bmu-bg");
  const settled = el.dataset.rendered === canvas.scene.id;
  el.dataset.rendered = canvas.scene.id;
  const cls = className + (settled ? " bmu-settled" : "");
  if (el.className !== cls) el.className = cls;
  if (front.className !== cls) front.className = cls;
  // Only rebuild what actually changed, so the fog, floating and flames keep running smoothly.
  if (el.dataset.src !== backHtml) {
    el.innerHTML = backHtml;
    el.dataset.src = backHtml;
    const newBg = el.querySelector(".bmu-bg");
    if (oldBg && newBg && oldBg.tagName === newBg.tagName && oldBg.getAttribute("src") === newBg.getAttribute("src")
        && oldBg.hasAttribute("autoplay") === newBg.hasAttribute("autoplay")) newBg.replaceWith(oldBg);
  }
  patchFront(front, frontHtml);
  measureFibreRatio(front);
  bakePortraits(castNow);
  syncAnimations(el);
  syncAnimations(front);
  watchLayers(el, front);
  startBackground(el);
  pauseCanvas(true);
  watchStage(front);
  fitNames(front);
  document.fonts?.ready.then(() => fitNames(front));   // re-check once the engraved font has loaded
  document.body.classList.add("bmu-landing-active");
}

const refresh = foundry.utils.debounce(render, 120);

async function onClick(event) {
  const btn = event.target.closest("[data-integrity]");
  if (btn) {
    event.preventDefault(); event.stopPropagation();
    if (!game.user.isGM) return;
    const actor = game.actors.get(btn.closest(".bmu-card")?.dataset.actorId);
    if (actor) await setIntegrity(actor, integrityFor(actor) + Number(btn.dataset.integrity));
    return;
  }
  if (event.target.closest(".bmu-soul")) return;
  const cardEl = event.target.closest(".bmu-card");
  if (!cardEl) return;
  event.preventDefault();
  event.stopPropagation();
  const actor = game.actors.get(cardEl.dataset.actorId);
  if (!actor) return;
  // Anyone who can see the character (its owner, the GM, or players given Limited/Observer) gets the sheet.
  if (actor.testUserPermission(game.user, "LIMITED")) {
    try {
      const sheet = actor.sheet;
      if (sheet.rendered && sheet.bringToFront) sheet.bringToFront();
      else if (sheet.rendered && sheet.bringToTop) sheet.bringToTop();
      else await sheet.render({ force: true });
      return;
    } catch (err) {
      console.warn(`${MOD} | Could not open sheet for ${actor.name}`, err);
    }
  }
  // No permission to see this character: show the portrait instead.
  try {
    const Popout = foundry.applications?.apps?.ImagePopout ?? globalThis.ImagePopout;
    new Popout({ src: actor.img, window: { title: actor.name } }).render({ force: true });
  } catch (err) {
    console.warn(`${MOD} | Could not open portrait`, err);
  }
}

/* -------------------------------------------- */
/*  Live updates                                */
/* -------------------------------------------- */

Hooks.on("canvasReady", refresh);
Hooks.on("updateScene", scene => { if (scene.id === canvas?.scene?.id) refresh(); });
for (const hook of ["createActor", "updateActor", "deleteActor", "updateUser", "userConnected"]) Hooks.on(hook, refresh);
for (const hook of ["createItem", "updateItem", "deleteItem",
                    "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
  Hooks.on(hook, doc => { if (doc.parent?.documentName === "Actor" || doc.actor) refresh(); });
}
