/* Zori Games — guest identity: a random cute name + inline SVG avatar,
   created on first visit and kept in LocalStorage (zori.games.guest.v1).
   No account, no image files: the avatar is generated deterministically
   from the stored seed, so the same seed always draws the same avatar
   (the future leaderboard only needs to store name + seed). */
import { esc } from "./utils.js";
import { readJson, writeJson } from "./storage.js";

const GUEST_KEY = "zori.games.guest.v1";
const USER_KEY = "zori.games.user.v1";
/* Google Sign-In (Boss 2026-12-22): guest play stays free; logging in
   with Gmail ties records/scores to the Google account instead. */
const GOOGLE_CLIENT_ID = "222936561356-06p0tcaqodhas6q7iq3dgukivh3t5ba9.apps.googleusercontent.com";

export function getUser() {
  const u = readJson(USER_KEY, null);
  if (u && typeof u.sub === "string" && /^\d{5,30}$/.test(u.sub) &&
      typeof u.name === "string" && u.name) return u;
  return null;
}

const NAME_RE = /^[^<>\u0000-\u001f\u007f]{1,32}$/;
const SEED_RE = /^[A-Za-z0-9_-]{1,64}$/;

/* Small deterministic PRNG: FNV-1a hash of the seed + mulberry32. */
function guestRng(seed) {
  let h = 0x811c9dc5;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

const NAME_FIRST = ["Mango", "Moon", "Star", "Bubble", "Peach", "Mint",
  "Honey", "Cloud", "Berry", "Mochi", "Sunny", "Lotus", "Cocoa", "Pudding",
  "Willow", "Bamboo"];
const NAME_SECOND = ["Cat", "Paw", "Bear", "Bunny", "Fox", "Panda",
  "Mango", "Star", "Moon", "Bean", "Cake", "Tiger", "Owl", "Frog",
  "Deer", "Koala"];

/* Cute guest name derived from the seed, e.g. "MangoCat42". */
export function guestNameFromSeed(seed) {
  const rng = guestRng(`${seed}#name`);
  return `${pick(rng, NAME_FIRST)}${pick(rng, NAME_SECOND)}${10 + Math.floor(rng() * 90)}`;
}

const BG_COLORS = ["#FFE3EC", "#E3F2FD", "#E8F5E9", "#FFF3E0", "#F3E5F5",
  "#E0F7FA", "#FFF8E1", "#EDE7F6", "#FCE4EC", "#E0F2F1"];
const FACE_COLORS = ["#FFDFC4", "#F1C27D", "#E0AC69", "#C68642", "#FFE0B2",
  "#FFF3E0", "#F8BBD0", "#C8E6C9", "#BBDEFB", "#D1C4E9"];
const HAIR_COLORS = ["#5D4037", "#3E2723", "#F9A825", "#EF6C00", "#AD1457",
  "#6A1B9A", "#1565C0", "#2E7D32", "#00838F", "#4E342E"];

/* Inline SVG avatar string (64x64) generated from a seed. Variants:
   background colour/pattern, face colour, cat/bear/bunny/no ears,
   hair tuft or fringe, bow/star/flower/cap accessory, eyes, mouth,
   optional gold bell. Pure string building — safe to reuse anywhere
   (header chip today, leaderboard rows later). */
export function avatarSvg(seed) {
  const rng = guestRng(seed);
  const bg = pick(rng, BG_COLORS);
  const face = pick(rng, FACE_COLORS);
  const hair = pick(rng, HAIR_COLORS);
  const ears = pick(rng, ["cat", "bear", "bunny", "none"]);
  const hairStyle = pick(rng, ["tuft", "fringe", "none"]);
  const accessory = pick(rng, ["bow", "star", "flower", "cap", "none", "none"]);
  const eyes = pick(rng, ["dots", "happy", "wink"]);
  const mouth = pick(rng, ["smile", "cat", "open"]);
  const pattern = pick(rng, ["dots", "stars", "none"]);
  const bell = rng() < 0.4;

  let deco = "";
  if (pattern === "dots") {
    for (let i = 0; i < 7; i++) {
      deco += `<circle cx="${(rng() * 64).toFixed(1)}" cy="${(rng() * 64).toFixed(1)}" r="${(1.6 + rng() * 2.2).toFixed(1)}" fill="#ffffff" opacity="0.55"/>`;
    }
  } else if (pattern === "stars") {
    for (let i = 0; i < 5; i++) {
      const x = 6 + rng() * 52, y = 6 + rng() * 52, r = 2 + rng() * 2;
      deco += `<path d="M${x.toFixed(1)} ${(y - r).toFixed(1)}l${(r * 0.35).toFixed(1)} ${(r * 0.75).toFixed(1)} ${(r * 0.8).toFixed(1)} ${(r * 0.1).toFixed(1)}-${(r * 0.6).toFixed(1)} ${(r * 0.55).toFixed(1)} ${(r * 0.15).toFixed(1)} ${(r * 0.8).toFixed(1)}-${(r * 0.7).toFixed(1)}-${(r * 0.4).toFixed(1)}-${(r * 0.7).toFixed(1)} ${(r * 0.4).toFixed(1)} ${(r * 0.15).toFixed(1)}-${(r * 0.8).toFixed(1)}-${(r * 0.6).toFixed(1)}-${(r * 0.55).toFixed(1)} ${(r * 0.8).toFixed(1)}-${(r * 0.1).toFixed(1)}Z" fill="#ffffff" opacity="0.7"/>`;
    }
  }

  let earSvg = "";
  if (ears === "cat") {
    earSvg = `<path d="M17 26 14 10l14 8Z" fill="${face}"/><path d="M47 26l3-16-14 8Z" fill="${face}"/>
      <path d="M18.5 22 17 14.5l8 4.5Z" fill="#F48FB1"/><path d="M45.5 22l1.5-7.5-8 4.5Z" fill="#F48FB1"/>`;
  } else if (ears === "bear") {
    earSvg = `<circle cx="16" cy="20" r="8" fill="${face}"/><circle cx="48" cy="20" r="8" fill="${face}"/>
      <circle cx="16" cy="20" r="4" fill="#F48FB1"/><circle cx="48" cy="20" r="4" fill="#F48FB1"/>`;
  } else if (ears === "bunny") {
    earSvg = `<ellipse cx="20" cy="12" rx="5.5" ry="12" fill="${face}" transform="rotate(-10 20 12)"/>
      <ellipse cx="44" cy="12" rx="5.5" ry="12" fill="${face}" transform="rotate(10 44 12)"/>
      <ellipse cx="20" cy="13" rx="2.6" ry="8" fill="#F48FB1" transform="rotate(-10 20 13)"/>
      <ellipse cx="44" cy="13" rx="2.6" ry="8" fill="#F48FB1" transform="rotate(10 44 13)"/>`;
  }

  let hairSvg = "";
  if (hairStyle === "tuft") {
    hairSvg = `<path d="M26 19q2-8 7-9-1 4 1 6 3-5 7-5-2 3-1 7-7-3-14 1Z" fill="${hair}"/>`;
  } else if (hairStyle === "fringe") {
    hairSvg = `<path d="M13.5 33a19 19 0 0 1 37 0q-4-7-9-6-3 4-9.5 4T22.5 27q-5-1-9 6Z" fill="${hair}"/>`;
  }

  let accessorySvg = "";
  if (accessory === "bow") {
    accessorySvg = `<g transform="translate(46 17)"><path d="M0 0-9-5v10Z" fill="#FF6B81"/><path d="M0 0l9-5v10Z" fill="#FF6B81"/><circle r="3" fill="#E8435F"/></g>`;
  } else if (accessory === "star") {
    accessorySvg = `<path d="M47 10l1.8 3.9 4.2.5-3.1 2.9.8 4.2-3.7-2-3.7 2 .8-4.2-3.1-2.9 4.2-.5Z" fill="#FFBE0B" stroke="#E09F00" stroke-width="0.8"/>`;
  } else if (accessory === "flower") {
    accessorySvg = `<g transform="translate(17 18)">${[0, 72, 144, 216, 288].map((a) =>
      `<ellipse cx="0" cy="-4.6" rx="3" ry="4.6" fill="#F8BBD0" transform="rotate(${a})"/>`).join("")}<circle r="2.8" fill="#FFBE0B"/></g>`;
  } else if (accessory === "cap") {
    accessorySvg = `<path d="M14 27a18 18 0 0 1 36 0Z" fill="${hair}"/><rect x="10" y="25.5" width="44" height="4.5" rx="2.25" fill="${hair}" opacity="0.75"/>`;
  }

  const eyeDot = (cx) => `<circle cx="${cx}" cy="37" r="2.3" fill="#33304D"/><circle cx="${cx + 0.8}" cy="36.2" r="0.8" fill="#ffffff"/>`;
  const eyeArc = (cx) => `<path d="M${cx - 3} 38q3-4 6 0" fill="none" stroke="#33304D" stroke-width="2" stroke-linecap="round"/>`;
  const eyesSvg = eyes === "happy" ? eyeArc(24) + eyeArc(40)
    : eyes === "wink" ? eyeDot(24) + eyeArc(40)
    : eyeDot(24) + eyeDot(40);

  const mouthSvg = mouth === "cat"
    ? `<path d="M26 44q3 3 6 0 3 3 6 0" fill="none" stroke="#33304D" stroke-width="1.8" stroke-linecap="round"/>`
    : mouth === "open"
    ? `<ellipse cx="32" cy="45" rx="3.2" ry="3.8" fill="#8D3B4F"/><ellipse cx="32" cy="46.8" rx="2" ry="1.6" fill="#F48FB1"/>`
    : `<path d="M27 43.5q5 4.5 10 0" fill="none" stroke="#33304D" stroke-width="2" stroke-linecap="round"/>`;

  return `<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">` +
    `<rect width="64" height="64" fill="${bg}"/>${deco}${earSvg}` +
    `<circle cx="32" cy="37" r="19" fill="${face}"/>${hairSvg}${accessorySvg}` +
    `<ellipse cx="19.5" cy="43" rx="4" ry="2.6" fill="#FF9EBB" opacity="0.55"/>` +
    `<ellipse cx="44.5" cy="43" rx="4" ry="2.6" fill="#FF9EBB" opacity="0.55"/>` +
    `${eyesSvg}${mouthSvg}` +
    (bell ? `<circle cx="32" cy="57.5" r="4" fill="#FFBE0B" stroke="#E09F00" stroke-width="1"/><circle cx="32" cy="58.8" r="1.1" fill="#8A6100"/>` : "") +
    `</svg>`;
}

function randomSeed() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let seed = "";
  try {
    const bytes = new Uint8Array(10);
    window.crypto.getRandomValues(bytes);
    bytes.forEach((b) => { seed += alphabet[b % alphabet.length]; });
  } catch {
    for (let i = 0; i < 10; i++) seed += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return seed;
}

/* The stored guest, created on first visit only. A corrupt/foreign
   value is replaced with a fresh guest. */
export function getGuest() {
  const user = getUser();
  if (user) {
    return {
      name: (user.displayName || user.name).replace(/[<>\u0000-\u001f\u007f]/g, "").slice(0, 32) || "Player",
      seed: "g" + user.sub,
      picture: user.picture || "",
      google: true,
    };
  }
  const saved = readJson(GUEST_KEY, null);
  if (saved && typeof saved.name === "string" && NAME_RE.test(saved.name) &&
      typeof saved.seed === "string" && SEED_RE.test(saved.seed)) {
    return { name: saved.name, seed: saved.seed };
  }
  const seed = randomSeed();
  const guest = { name: guestNameFromSeed(seed), seed };
  writeJson(GUEST_KEY, guest);
  return guest;
}

/* Header order: search lens, heart, avatar (menu button stays last on
   mobile). Every page shares the static header, so inject the chip. */
export function initGuestHeader() {
  const actions = document.querySelector(".header-actions");
  if (!actions || actions.querySelector(".guest-chip")) return;
  const guest = getGuest();
  const chip = document.createElement("span");
  chip.className = "guest-chip";
  chip.title = `Playing as ${guest.name}`;
  chip.setAttribute("aria-label", `Guest profile: ${guest.name}`);
  chip.innerHTML = `<span class="guest-avatar">${guest.picture
      ? `<img src="${esc(guest.picture)}" alt="" referrerpolicy="no-referrer">`
      : avatarSvg(guest.seed)}</span>` +
    `<span class="guest-name">${esc(guest.name)}</span>`;
  const menuBtn = actions.querySelector(".menu-btn");
  if (menuBtn) actions.insertBefore(chip, menuBtn);
  else actions.append(chip);
  chip.setAttribute("role", "button");
  chip.tabIndex = 0;
  chip.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chip.click(); } };
  chip.title = guest.name;
  chip.onclick = (e) => { e.stopPropagation(); toggleProfileMenu(chip, guest); };
  if (!guest.google) {

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      try {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          /* FedCM account chooser instead of a popup window: popup
             blockers killed the GSI popup (Boss console 2026-12-24,
             "[GSI_LOGGER]: Failed to open popup window"). Browsers
             without FedCM fall back to the popup automatically. */
          use_fedcm_for_button: true,
          ux_mode: "popup",
          callback: async ({credential}) => {
            try {
              const {profile} = await window.ZoriPets.api({type:"login",credential});
              writeJson(USER_KEY, profile);
              location.reload();
            } catch { alert("Sign-in unavailable. Your guest progress is still saved."); }
          },
        });
        window.zoriLoginReady = true;
        renderLogin();
      } catch { /* GIS unavailable: guest play continues */ }
    };
    script.onerror = () => {
      const slot = document.querySelector(".google-login");
      if (slot) slot.textContent = "Google Sign In မရသေးဘူး — Guest အနေနဲ့ ဆော့လို့ရတယ်";
    };
    document.head.append(script);
  }
}

window.ZoriGuest = { getGuest, avatarSvg, guestNameFromSeed };
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGuestHeader, { once: true });
} else {
  initGuestHeader();
}

const GAME_NAMES = {
  "perfect-pour": "💧 ရေအတိအကျ လောင်းမယ်",
  "mango-catcher": "🥭 အသီးဖမ်းမယ်",
};

/* Profile dropdown: rename + my scores (+ Google logout). */
function renderLogin() {
  const slot = document.querySelector(".google-login");
  if (!slot || !window.zoriLoginReady) return;
  /* Measure before clearing: the slot is inline-flex, so emptying it
     first collapses clientWidth to 0 and GSI renders a 0-width,
     unclickable button (Boss report 2026-12-24). */
  const menuWidth = slot.closest(".profile-menu")?.clientWidth || 320;
  const width = Math.max(200, Math.min(280, menuWidth - 32));
  slot.textContent = "";
  google.accounts.id.renderButton(slot, {
    type:"standard", theme:"filled_blue", size:"large", shape:"pill",
    width
  });
}
function toggleProfileMenu(chip, guest) {
  document.querySelector(".profile-menu")?.remove();
  const user = getUser();
  const menu = document.createElement("div");
  menu.className = "profile-menu";
  menu.innerHTML =
    `<div class="profile-head"><span class="guest-avatar">${guest.picture
      ? `<img src="${esc(guest.picture)}" alt="" referrerpolicy="no-referrer">`
      : avatarSvg(guest.seed)}</span><div><strong>${esc(guest.name)}</strong>` +
    (user?.email ? `<small>${esc(user.email)}</small>` : `<small>Guest</small>`) +
    `</div></div>` +
    `<label class="profile-label">နာမည်ပြောင်းရန် / Name</label>` +
    `<div class="profile-rename"><input maxlength="32" value="${esc(guest.name)}">` +
    `<button type="button">သိမ်းမယ်</button></div>` +
    `<div class="profile-label">🏆 ကျွန်တော့် Score များ</div>` +
    `<div class="profile-scores">ခဏစောင့်ပါ…</div>` +
    (user ? `<button type="button" class="profile-logout">Google ထွက်မယ် / Log out</button>` : "");
  if (!user) menu.insertAdjacentHTML("afterbegin", '<div class="google-login">Google Sign In unavailable</div>' +
    '<small class="google-login-hint">Popup blocked ဖြစ်ရင် browser settings မှာ ဒီ site အတွက် popups Allow လုပ်ပေးပါ</small>');
  document.body.append(menu);
  renderLogin();
  const r = chip.getBoundingClientRect();
  menu.style.top = (r.bottom + 8) + "px";
  menu.style.right = Math.max(8, innerWidth - r.right) + "px";
  menu.onclick = (e) => e.stopPropagation();
  document.addEventListener("click", () => menu.remove(), { once: true });
  const input = menu.querySelector("input");
  menu.querySelector(".profile-rename button").onclick = () => {
    const name = input.value.trim().slice(0, 32);
    if (!name || /[<>\u0000-\u001f\u007f]/.test(name)) { input.focus(); return; }
    if (user) writeJson(USER_KEY, { ...user, displayName: name });
    else {
      const saved = readJson(GUEST_KEY, null) || {};
      writeJson(GUEST_KEY, { ...saved, name, seed: guest.seed });
    }
    location.reload();
  };
  const logout = menu.querySelector(".profile-logout");
  if (logout) logout.onclick = async () => {
    try { await window.ZoriPets.api({type:"logout"}); } catch { /* clear local profile even offline */ }
    try { localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
    location.reload();
  };
  fetch(`/api/scores?me=${encodeURIComponent(guest.seed)}`)
    .then((res) => res.ok ? res.json() : Promise.reject())
    .then((d) => {
      const box = menu.querySelector(".profile-scores");
      if (!box) return;
      box.innerHTML = d.scores?.length
        ? d.scores.map((s) =>
            `<div class="profile-score"><span>${esc(GAME_NAMES[s.gameId] || s.gameId)}</span>` +
            `<strong>${Number(s.score).toLocaleString()}</strong><small>Rank #${s.rank}</small></div>`).join("")
        : "Score မရှိသေးဘူး — ဆော့ကြည့်ပါ 🎮";
    })
    .catch(() => {
      const box = menu.querySelector(".profile-scores");
      if (box) box.textContent = "Score ကြည့်လို့မရသေးဘူး";
    });
}
