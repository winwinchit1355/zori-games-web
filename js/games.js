/* Zori Games — catalog/settings/categories loading + validation. */
import { isSafeUrl, FALLBACK_IMG } from "./utils.js";

export const STATUSES = ["coming-soon", "testing", "published", "maintenance", "in-development", "early-access", "released"];
export const COLLECTIONS = ["mini", "original"];
export const LAUNCH_MODES = ["external", "embedded", "self-hosted"];
export const ORIENTATIONS = ["portrait", "landscape", "responsive"];
export const ASPECT_RATIOS = ["9:16", "16:9", "4:3", "1:1"];
export const STATUS_LABELS = {
  "coming-soon": "Coming Soon", "testing": "Testing",
  "published": "Play Now", "maintenance": "Maintenance",
  "in-development": "In Development", "early-access": "Early Access",
  "released": "Released"
};
export const gameHref = (game) => game.collection === "original"
  ? `original.html?game=${encodeURIComponent(game.id)}`
  : `play.html?game=${encodeURIComponent(game.id)}`;
export const DEFAULT_SETTINGS = {
  siteName: "Zori Games", studioName: "Zori Game Studio", tagline: "Small Games. Big Fun.",
  defaultLanguage: "en",
  socialLinks: { facebook: null, tiktok: null, youtube: null },
  features: { favorites: true, recentlyPlayed: true, search: true, categories: true, sharing: true, darkMode: false },
  feedback: { googleFormUrl: null, email: null, endpoint: null }
};

export function normalizeGame(game, categories) {
  if (!game || typeof game.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(game.id)) return null;
  if (typeof game.title !== "string" || !game.title) return null;
  if (!STATUSES.includes(game.status) || !LAUNCH_MODES.includes(game.launchMode)) return null;
  const category = typeof game.category === "string" && game.category ? game.category.toLowerCase() : "casual";
  const cat = (categories || []).find((c) => c.id === category);
  const controls = game.controls && typeof game.controls === "object"
    ? { desktop: String(game.controls.desktop || ""), mobile: String(game.controls.mobile || "") }
    : { desktop: typeof game.controls === "string" ? game.controls : "", mobile: "" };
  const collection = game.collection === "originals" ? "original"
    : (COLLECTIONS.includes(game.collection) ? game.collection : "mini");
  return {
    ...game,
    collection,
    spotlight: game.spotlight === true,
    hidden: game.hidden === true,
    screenshots: Array.isArray(game.screenshots) ? game.screenshots.filter((x) => isSafeUrl(x)) : [],
    characters: Array.isArray(game.characters) ? game.characters : [],
    features: Array.isArray(game.features) ? game.features : [],
    updates: Array.isArray(game.updates) ? game.updates : [],
    downloadLinks: Array.isArray(game.downloadLinks) ? game.downloadLinks.filter((d) => d && isSafeUrl(d.url)) : [],
    trailer: isSafeUrl(game.trailer) ? game.trailer : null,
    category,
    categoryLabel: cat ? cat.label : category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    description: typeof game.description === "string" ? game.description : "",
    tags: Array.isArray(game.tags) ? game.tags.filter((t) => typeof t === "string") : [],
    thumbnail: isSafeUrl(game.thumbnail) ? game.thumbnail : FALLBACK_IMG,
    banner: isSafeUrl(game.banner) ? game.banner : (isSafeUrl(game.thumbnail) ? game.thumbnail : FALLBACK_IMG),
    orientation: ORIENTATIONS.includes(game.orientation) ? game.orientation : "portrait",
    aspectRatio: ASPECT_RATIOS.includes(game.aspectRatio) ? game.aspectRatio : "9:16",
    gameUrl: isSafeUrl(game.gameUrl) ? game.gameUrl : null,
    releaseDate: game.releaseDate || null,
    updatedAt: game.updatedAt || null,
    instructions: Array.isArray(game.instructions) ? game.instructions
      : (Array.isArray(game.howToPlay) ? game.howToPlay : []),
    controls
  };
}

/* Hidden games stay in the catalog (data/detail/assets kept) but are
   filtered out of every listing, search and showcase display. */
export const isVisible = (game) => game.hidden !== true;

export const isPlayable = (game) =>
  (["published", "testing", "early-access", "released"].includes(game.status)) && !!game.gameUrl && isSafeUrl(game.gameUrl);

export function availability(game) {
  if (game.status === "maintenance") return { label: "Temporarily Unavailable", playable: false };
  if (game.status === "in-development") return { label: "Learn More", playable: false };
  if (game.status === "coming-soon") return { label: "View Details", playable: false };
  if (!game.gameUrl) return { label: "Not available yet", playable: false };
  return { label: game.status === "testing" ? "Play Test Version" : "Play Now", playable: true };
}


/* Embedded fallback so the portal also works opened as file:// (fetch blocked). */
export const FALLBACK_GAMES = [
  {
    "id": "mango-catcher",
    "title": "Fruit Catcher",
    "titleMm": "အသီးဖမ်းမယ်",
    "description": "Catch only the target fruit each round — mango, apple, orange or grape. Wrong fruit costs a life, a stone ends the game!",
    "descriptionMm": "တစ်ပွဲချင်း target အသီးကိုပဲ ဖမ်းပါ။ အသီးမှားဖမ်းရင် အသက်လျော့၊ ကျောက်ခဲထိရင် game over!",
    "category": "casual",
    "tags": [
      "fruit",
      "catch",
      "arcade",
      "myanmar",
      "အသီး"
    ],
    "thumbnail": "assets/thumbnails/mango-catcher.png",
    "banner": "assets/banners/mango-catcher.png",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": true,
    "status": "published",
    "launchMode": "self-hosted",
    "gameUrl": "games/mango-catcher/index.html",
    "version": "0.1.0",
    "releaseDate": "2026-12-17",
    "updatedAt": "2026-12-17",
    "platforms": [
      "web"
    ],
    "controls": {
      "desktop": "Use A/D, arrow keys or mouse drag.",
      "mobile": "Drag your finger left and right."
    },
    "instructions": [
      "Each round shows a target fruit: mango, apple, orange or grape.",
      "Catch only the target fruit for +10 points.",
      "Catching a wrong fruit loses 1 life. Catching a stone ends the game.",
      "Fruits fall faster and more often the longer you play.",
      "ESC or the pause button pauses the game."
    ],
    "collection": "mini",
    "instructionsMy": [
      "တစ်ပွဲချင်း target အသီး (သရက်/ပန်းသီး/လိမ္မော်/စပျစ်) ပြမယ်။",
      "Target အသီးကိုပဲ ဖမ်းရင် +10 မှတ်။",
      "အသီးမှားဖမ်းရင် အသက် ၁ လျော့၊ ကျောက်ခဲထိရင် game over။",
      "ကြာလာလေ အသီးကျ မြန်လေ များလေ။",
      "ESC သို့မဟုတ် pause ခလုတ်နဲ့ ရပ်နိုင်တယ်။"
    ]
  },
  {
    "id": "perfect-pour",
    "title": "Perfect Pour",
    "titleMm": "ရေအတိအကျ လောင်းမယ်",
    "description": "Drag to tilt the pitcher and fill the glass into the green target zone before time runs out. One overflow ends the game!",
    "descriptionMm": "Drag ဆွဲပြီး ကရားစောင်းကာ အချိန်မကုန်ခင် ဖန်ခွက်ကို အစိမ်း target zone အထိ ဖြည့်ပါ။ တစ်ကြိမ်လျှံရင် game over!",
    "category": "casual",
    "tags": [
      "pour",
      "precision",
      "skill",
      "water",
      "myanmar",
      "ရေ"
    ],
    "thumbnail": "assets/thumbnails/perfect-pour.png",
    "banner": "assets/banners/perfect-pour.png",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": false,
    "status": "published",
    "launchMode": "self-hosted",
    "gameUrl": "games/perfect-pour/index.html",
    "version": "0.1.0",
    "releaseDate": "2026-12-21",
    "updatedAt": "2026-12-21",
    "platforms": [
      "web"
    ],
    "controls": {
      "desktop": "Press and drag anywhere — drag distance tilts the pitcher. Release to stop pouring.",
      "mobile": "Touch and drag anywhere — drag distance tilts the pitcher. Release to stop pouring."
    },
    "instructions": [
      "Press anywhere and drag: the farther you drag, the more the pitcher tilts.",
      "Fill the glass into the green target zone before the timer ends.",
      "Overflow or run out of time and the game is over.",
      "Each level gives less time and a higher target."
    ],
    "collection": "mini",
    "instructionsMy": [
      "နေရာရာနှိပ်ပြီး drag ဆွဲပါ — ဝေးဝေးဆွဲလေ ကရားပိုစောင်းလေ။",
      "အချိန်မကုန်ခင် ဖန်ခွက်ကို အစိမ်း target zone အထိ ဖြည့်ပါ။",
      "လျှံရင် ဒါမှမဟုတ် အချိန်ကုန်ရင် game over။",
      "Level တက်လေ အချိန်နည်းပြီး target ပိုမြင့်လေ။"
    ]
  },
  {
    "id": "thaton-valley",
    "title": "Thaton Valley",
    "titleMm": "သထုံချိုင့်ဝှမ်း",
    "description": "A cozy farming and life-sim adventure set in Thaton, Mon State. Grow crops, cook Myanmar dishes and rebuild your family farm.",
    "category": "simulation",
    "collection": "original",
    "tags": [
      "farming",
      "life-sim",
      "myanmar",
      "thaton",
      "adventure"
    ],
    "thumbnail": "assets/thumbnails/thaton-valley.jpg",
    "banner": "assets/banners/thaton-valley.jpg",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": false,
    "status": "in-development",
    "launchMode": "external",
    "gameUrl": null,
    "version": "0.1.0",
    "releaseDate": null,
    "updatedAt": null,
    "platforms": [],
    "spotlight": true,
    "hidden": true,
    "genre": "Farming / Life Simulation",
    "trailer": null,
    "screenshots": [],
    "characters": [],
    "downloadLinks": [],
    "story": null,
    "features": [],
    "updates": [],
    "releaseInfo": null
  }
];
export const FALLBACK_CATEGORIES = [
  { "id": "casual", "label": "Casual", "labelMm": "ပေါ့ပေါ့ပါးပါး" },
  { "id": "arcade", "label": "Arcade", "labelMm": "အာကေး" },
  { "id": "puzzle", "label": "Puzzle", "labelMm": "ပဟေဠိ" },
  { "id": "adventure", "label": "Adventure", "labelMm": "စွန့်စားခန်း" },
  { "id": "simulation", "label": "Simulation", "labelMm": "တုပဖန်တီး" },
  { "id": "strategy", "label": "Strategy", "labelMm": "ဗျူဟာ" },
  { "id": "sports", "label": "Sports", "labelMm": "အားကစား" }
];

async function fetchJson(path, fallback) {
  try {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch { return fallback; }
}

export async function loadSiteData() {
  const [settingsRaw, categoriesRaw, catalogRaw] = await Promise.all([
    fetchJson("data/settings.json", null),
    fetchJson("data/categories.json", FALLBACK_CATEGORIES),
    fetchJson("data/games.json", FALLBACK_GAMES)
  ]);
  const settings = {
    ...DEFAULT_SETTINGS, ...(settingsRaw || {}),
    socialLinks: { ...DEFAULT_SETTINGS.socialLinks, ...((settingsRaw || {}).socialLinks || {}) },
    features: { ...DEFAULT_SETTINGS.features, ...((settingsRaw || {}).features || {}) },
    feedback: { ...DEFAULT_SETTINGS.feedback, ...((settingsRaw || {}).feedback || {}) }
  };
  const categories = (Array.isArray(categoriesRaw) ? categoriesRaw : [])
    .filter((c) => c && typeof c.id === "string" && typeof c.label === "string");
  const seen = new Set(); const games = [];
  for (const raw of catalogRaw) {
    const game = normalizeGame(raw, categories);
    if (!game) { console.warn("Skipping invalid catalog entry", raw && raw.id); continue; }
    if (seen.has(game.id)) { console.warn("Skipping duplicate game id", game.id); continue; }
    seen.add(game.id); games.push(game);
  }
  return { settings, categories, games };
}
