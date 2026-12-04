/**
 * By Mist Undone — start-up prompt for Reduced effects
 * Each time Foundry loads, asks this computer whether to use Reduced effects, until "Don't ask again" is ticked.
 */
const MOD = "by-mist-undone-landing";

Hooks.once("init", () => {
  game.settings.register(MOD, "askReduced", {
    name: "Ask about reduced effects at start-up",
    hint: "Only changes this computer. Shows a question each time Foundry loads asking whether to use Reduced effects.",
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
      <header id="bmu-lite-h">By Mist Undone: reduced effects?</header>
      <p>Reduced effects freezes the landing page: a still mist picture, steady flames and glows, and nothing moving or reacting to the mouse. It looks the same, just still. Use it if the page is slow or your computer struggles.</p>
      <p>Currently: <b>${on ? "Reduced effects" : "Full effects"}</b>. You can change this later in Configure Settings.</p>
      <label class="bmu-lite-ask"><input type="checkbox"> Don't ask again on this computer</label>
      <footer>
        <button type="button" data-lite="0">Full effects</button>
        <button type="button" data-lite="1">Reduced effects</button>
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
