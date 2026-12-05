/**
 * By Mist Undone — start-up prompt for Reduced effects
 * Each time Foundry loads, offers this computer the advanced (animated) graphics, until "Don't ask again" is ticked.
 * Simple graphics (Reduced effects) is the default; players opt in to advanced.
 */
const MOD = "by-mist-undone-landing";

Hooks.once("init", () => {
  game.settings.register(MOD, "askReduced", {
    name: "Ask about graphics at start-up",
    hint: "Only changes this computer. Each time Foundry loads, asks whether to use simple or advanced graphics on the landing page.",
    scope: "client", config: true, type: Boolean, default: true
  });
});

Hooks.once("ready", () => {
  if (!game.settings.get(MOD, "askReduced")) return;
  setTimeout(showPrompt, 600);     // let Foundry's own start-up windows settle first
});

function showPrompt() {
  if (document.getElementById("bmu-lite-prompt")) return;
  const on = !!game.settings.get(MOD, "reducedEffects");
  const wrap = document.createElement("div");
  wrap.id = "bmu-lite-prompt";
  wrap.innerHTML = `
    <div class="bmu-crop-box" role="dialog" aria-modal="true" aria-labelledby="bmu-lite-h">
      <header id="bmu-lite-h">By Mist Undone: graphics</header>
      <p>The landing page uses <b>simple graphics</b> by default: everything is drawn, but nothing moves. <b>Advanced graphics</b> adds the moving mist, flickering flames, swaying cords and glows. It needs a capable computer and graphics card.</p>
      <p><b>Stuttering or low frame rate?</b> Check that hardware (graphics) acceleration is turned on in your browser settings. Foundry also runs noticeably better in a Chromium-based browser (Chrome, Edge, Brave, Opera) or the Foundry desktop app than in Firefox.</p>
      <p>Currently: <b>${on ? "Simple graphics" : "Advanced graphics"}</b>. You can change this later in Configure Settings → By Mist Undone → Reduced effects.</p>
      <label class="bmu-lite-ask"><input type="checkbox"> Don't ask again on this computer</label>
      <footer>
        <button type="button" data-lite="1">Simple graphics</button>
        <button type="button" data-lite="0">Advanced graphics</button>
      </footer>
    </div>`;
  document.body.appendChild(wrap);
  const btns = wrap.querySelectorAll("[data-lite]");
  btns.forEach(b => b.classList.toggle("bmu-crop-primary", (b.dataset.lite === "1") === on));
  wrap.querySelector(`[data-lite="${on ? 1 : 0}"]`).focus();

  const choose = async lite => {
    const stop = wrap.querySelector(".bmu-lite-ask input").checked;
    wrap.remove();
    if (stop) await game.settings.set(MOD, "askReduced", false);
    if (lite !== null && lite !== on) await game.settings.set(MOD, "reducedEffects", lite);
  };
  btns.forEach(b => b.addEventListener("click", () => choose(b.dataset.lite === "1")));
  wrap.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.stopPropagation(); choose(null); } });
}
