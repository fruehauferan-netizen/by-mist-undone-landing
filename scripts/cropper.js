/**
 * By Mist Undone — square portrait cropper
 * When a Character actor gets a portrait that isn't square, a crop window opens for the person who set it.
 * They pick a square; the module saves it as a new image and uses it as the portrait.
 * Users without the "Upload New Files" permission hand the crop to an active GM's browser, which saves it.
 */
const MOD = "by-mist-undone-landing";
const SOCKET = `module.${MOD}`;
const MAX_SIDE = 1024;                   // saved crops are at most 1024 × 1024
const pendingOld = new Map();            // actorId -> portrait before this client's change
let open = false;

Hooks.once("init", () => {
  game.settings.register(MOD, "squareCrop", {
    name: "Square portrait crop",
    hint: "When a non-square portrait is set on a Character, open a crop window so the saved portrait is square. Players without upload permission need a GM logged in to save the crop.",
    scope: "world", config: true, type: Boolean, default: true
  });
});

Hooks.once("ready", () => {
  game.socket.on(SOCKET, onSocket);
});

/* remember the old portrait on the client making the change, so Cancel can put it back */
Hooks.on("preUpdateActor", (actor, changes, _opts, userId) => {
  if (userId !== game.user.id || !("img" in changes)) return;
  pendingOld.set(actor.id, actor._source?.img ?? actor.img);
});

Hooks.on("updateActor", (actor, changes, opts, userId) => {
  if (userId !== game.user.id || !("img" in changes)) return;
  const oldImg = pendingOld.get(actor.id); pendingOld.delete(actor.id);
  if (opts?.bmuCropped || actor.type !== "character") return;
  if (!game.settings.get(MOD, "squareCrop")) return;
  checkPortrait(actor, actor.img, oldImg);
});

async function checkPortrait(actor, src, oldImg) {
  if (!src || /\/(mystery-man|icons\/svg)\b/.test(src) || /\.svg(\?|$)/i.test(src)) return;
  let img;
  try { img = await loadImage(src); }
  catch { return; }                                // can't read it: leave it alone
  if (Math.abs(img.naturalWidth - img.naturalHeight) <= 2) return;
  if (open) return;
  openCropper(actor, img, src, oldImg);
}

const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/* -------------------------------------------- */
/*  Crop window                                 */
/* -------------------------------------------- */

function openCropper(actor, img, src, oldImg) {
  open = true;
  const W = img.naturalWidth, H = img.naturalHeight;
  const wrap = document.createElement("div");
  wrap.id = "bmu-cropper";
  wrap.innerHTML = `
    <div class="bmu-crop-box" role="dialog" aria-label="Crop portrait">
      <header>Crop ${esc(actor.name)}'s portrait to a square</header>
      <p>Drag the square to frame the face. Scroll or drag the corner to resize.</p>
      <div class="bmu-crop-stage">
        <img src="" alt="" draggable="false">
        <div class="bmu-crop-sel"><i class="bmu-crop-handle"></i></div>
      </div>
      <footer>
        <button type="button" data-act="cancel">Cancel</button>
        <button type="button" data-act="save" class="bmu-crop-primary">Crop &amp; save</button>
      </footer>
    </div>`;
  document.body.appendChild(wrap);
  const stageImg = wrap.querySelector(".bmu-crop-stage img");
  const sel = wrap.querySelector(".bmu-crop-sel");
  stageImg.src = img.src;

  // selection in source pixels
  const minSide = Math.min(W, H);
  const s = { size: minSide, x: (W - minSide) / 2, y: (H - minSide) / 2 };
  const scale = () => stageImg.clientWidth / W;          // screen px per source px
  const clamp = () => {
    s.size = Math.max(Math.min(64, minSide), Math.min(minSide, s.size));
    s.x = Math.max(0, Math.min(W - s.size, s.x));
    s.y = Math.max(0, Math.min(H - s.size, s.y));
  };
  const draw = () => {
    const k = scale();
    Object.assign(sel.style, { left: `${s.x * k}px`, top: `${s.y * k}px`, width: `${s.size * k}px`, height: `${s.size * k}px` });
  };
  stageImg.addEventListener("load", draw);
  if (stageImg.complete) requestAnimationFrame(draw);

  let drag = null;
  sel.addEventListener("pointerdown", ev => {
    ev.preventDefault();
    sel.setPointerCapture(ev.pointerId);
    drag = { mode: ev.target.classList.contains("bmu-crop-handle") ? "size" : "move",
             px: ev.clientX, py: ev.clientY, x: s.x, y: s.y, size: s.size };
  });
  sel.addEventListener("pointermove", ev => {
    if (!drag) return;
    const k = scale(), dx = (ev.clientX - drag.px) / k, dy = (ev.clientY - drag.py) / k;
    if (drag.mode === "move") { s.x = drag.x + dx; s.y = drag.y + dy; }
    else { s.size = drag.size + Math.max(dx, dy); s.x = drag.x; s.y = drag.y; }
    clamp(); draw();
  });
  const endDrag = () => { drag = null; };
  sel.addEventListener("pointerup", endDrag);
  sel.addEventListener("pointercancel", endDrag);
  wrap.querySelector(".bmu-crop-stage").addEventListener("wheel", ev => {
    ev.preventDefault();
    const cx = s.x + s.size / 2, cy = s.y + s.size / 2;
    s.size *= ev.deltaY > 0 ? 1.06 : 1 / 1.06;
    s.x = cx - s.size / 2; s.y = cy - s.size / 2;
    clamp(); draw();
  }, { passive: false });
  const onResize = () => draw();
  window.addEventListener("resize", onResize);

  const close = () => { window.removeEventListener("resize", onResize); wrap.remove(); open = false; };

  wrap.querySelector('[data-act="cancel"]').addEventListener("click", async () => {
    close();
    if (oldImg !== undefined && oldImg !== src) {
      await actor.update({ img: oldImg }, { bmuCropped: true });
      ui.notifications.info(`${actor.name}'s portrait was not changed. Portraits must be square.`);
    }
  });

  wrap.querySelector('[data-act="save"]').addEventListener("click", async ev => {
    ev.currentTarget.disabled = true;
    let blob;
    try { blob = await cropToBlob(img, s); }
    catch (err) {
      console.error(`${MOD} | crop failed`, err);
      ui.notifications.error("This image can't be cropped here (it may be hosted on another site). Upload it to Foundry first.");
      close(); return;
    }
    close();
    const name = fileName(actor, blob.type);
    if (game.user.can("FILES_UPLOAD")) {
      const path = await uploadBlob(blob, name);
      if (path) await actor.update({ img: path }, { bmuCropped: true });
      return;
    }
    const gm = game.users.activeGM ?? game.users.find(u => u.isGM && u.active);
    if (!gm) {
      ui.notifications.warn("A GM needs to be logged in to save cropped portraits. Your portrait was kept as it is for now.");
      return;
    }
    game.socket.emit(SOCKET, { type: "crop-upload", actorId: actor.id, name, data: await blobToDataURL(blob), from: game.user.id });
    ui.notifications.info("Cropped portrait sent to the GM to save.");
  });
}

function cropToBlob(img, s) {
  const side = Math.round(Math.min(s.size, MAX_SIDE));
  const c = document.createElement("canvas");
  c.width = c.height = side;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, s.x, s.y, s.size, s.size, 0, 0, side, side);
  return new Promise((resolve, reject) => {
    try {
      c.toBlob(b => b ? resolve(b) : reject(new Error("empty canvas")), "image/webp", 0.92);
    } catch (err) { reject(err); }      // tainted canvas (cross-site image)
  });
}

function fileName(actor, type) {
  const ext = type === "image/webp" ? "webp" : "png";
  const slug = (actor.name || "portrait").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "portrait";
  return `${slug}-${actor.id}-${Date.now().toString(36)}.${ext}`;
}

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

/* -------------------------------------------- */
/*  Saving                                      */
/* -------------------------------------------- */

function picker() {
  return foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
}

async function ensureDir(dir) {
  const FP = picker();
  let path = "";
  for (const part of dir.split("/")) {
    path = path ? `${path}/${part}` : part;
    try { await FP.createDirectory("data", path, {}); } catch { /* already there */ }
  }
}

async function uploadBlob(blob, name) {
  const dir = `bmu-portraits/${game.world.id}`;
  try {
    await ensureDir(dir);
    const file = new File([blob], name, { type: blob.type });
    const res = await picker().upload("data", dir, file, {}, { notify: false });
    const path = res?.path ?? (res?.status === "success" ? `${dir}/${name}` : null);
    if (!path) throw new Error(res?.message ?? "upload failed");
    return path;
  } catch (err) {
    console.error(`${MOD} | portrait upload failed`, err);
    ui.notifications.error("Couldn't save the cropped portrait. Check the console (F12) for details.");
    return null;
  }
}

/* GM side: save a crop a player sent */
async function onSocket(msg) {
  if (msg?.type !== "crop-upload") return;
  const gm = game.users.activeGM ?? game.users.find(u => u.isGM && u.active);
  if (!gm?.isSelf) return;                          // only one GM saves it
  const actor = game.actors.get(msg.actorId);
  const sender = game.users.get(msg.from);
  if (!actor || !sender || !actor.testUserPermission(sender, "OWNER")) return;
  if (typeof msg.data !== "string" || !msg.data.startsWith("data:image/")) return;
  const blob = await (await fetch(msg.data)).blob();
  const safeName = String(msg.name).replace(/[^a-z0-9._-]/gi, "-");
  const path = await uploadBlob(blob, safeName);
  if (path) await actor.update({ img: path }, { bmuCropped: true });
}
