/* Zori Games — share: Web Share API, clipboard, manual-copy dialog fallback. */
import { esc } from "./utils.js";
import { toast } from "./components.js";

function manualFallback(url) {
  let dialog = document.getElementById("share-dialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "share-dialog";
    dialog.setAttribute("aria-label", "Copy game link");
    document.body.appendChild(dialog);
  }
  dialog.innerHTML = `<h2>Copy this link</h2>
    <label>Game link<input type="text" readonly value="${esc(url)}" id="share-url-input"></label>
    <div class="dialog-actions"><button type="button" class="btn btn-ghost" id="share-close">Close</button>
    <button type="button" class="btn" id="share-copy">Copy</button></div>`;
  dialog.querySelector("#share-close").addEventListener("click", () => dialog.close());
  dialog.querySelector("#share-copy").addEventListener("click", async () => {
    const input = dialog.querySelector("#share-url-input");
    input.select();
    try { await navigator.clipboard.writeText(url); toast("Link copied!"); dialog.close(); }
    catch { document.execCommand && document.execCommand("copy"); toast("Link selected — press Ctrl+C to copy"); }
  });
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  const input = dialog.querySelector("#share-url-input");
  input.focus(); input.select();
}

export async function shareGame(game) {
  const url = new URL(`play.html?game=${encodeURIComponent(game.id)}`, window.location.href).href;
  const text = `Can you beat my score in ${game.title}? 🥭 Play now on Zori Games!`;
  if (navigator.share) {
    try { await navigator.share({ title: `${game.title} — Zori Games`, text, url }); return; }
    catch (e) { if (e && e.name === "AbortError") return; /* fall through */ }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(url); toast("Link copied! Share it with friends 🎮"); return; }
    catch { /* fall through to manual */ }
  }
  manualFallback(url);
}
