import { sfx, unlockAudio } from "./fx/sound.js";
import { ambient } from "./fx/ambient.js";

export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const root = () => document.getElementById("app");
let cleanup = null;

export function show(el, onLeave) {
  if (cleanup) { try { cleanup(); } catch {} }
  cleanup = onLeave || null;
  const r = root();
  r.innerHTML = "";
  r.appendChild(el);
  el.classList.add("screen-in");
}

export function toast(text, ms = 2200) {
  let box = document.getElementById("toasts");
  if (!box) { box = h(`<div id="toasts"></div>`); document.body.appendChild(box); }
  const t = h(`<div class="toast">${esc(text)}</div>`);
  box.appendChild(t);
  setTimeout(() => t.classList.add("out"), ms);
  setTimeout(() => t.remove(), ms + 400);
}

// Modal genérico. content: elemento o html. Devuelve {el, close}
export function modal(content, { cls = "", closable = true, onClose } = {}) {
  const wrap = h(`<div class="modal-wrap"><div class="modal ${cls}"></div></div>`);
  const box = wrap.firstElementChild;
  if (typeof content === "string") box.innerHTML = content; else box.appendChild(content);
  const close = () => { wrap.classList.add("out"); setTimeout(() => wrap.remove(), 250); if (onClose) onClose(); };
  if (closable) wrap.addEventListener("pointerdown", (e) => { if (e.target === wrap) close(); });
  document.body.appendChild(wrap);
  return { el: box, wrap, close };
}

export function confirmBox(text, yes = "Sí", no = "No") {
  return new Promise((res) => {
    const m = modal(`<p class="m-text">${esc(text)}</p><div class="row gap center"><button class="btn ghost" data-v="0">${esc(no)}</button><button class="btn gold" data-v="1">${esc(yes)}</button></div>`, { cls: "gc gc-confirm", onClose: () => res(false) });
    m.el.querySelectorAll("button").forEach((b) => b.onclick = () => { res(b.dataset.v === "1"); m.close(); });
  });
}

// sonido al tocar cualquier botón
document.addEventListener("pointerdown", (e) => {
  unlockAudio();
  try { window.__voiceResume && window.__voiceResume(); } catch {}
  if (document.querySelector(".scene")) ambient.start();
  if (e.target.closest("button, .tap")) sfx.click();
}, true);
