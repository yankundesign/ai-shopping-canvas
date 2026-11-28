// Canvas state, kept in memory and saved to data/canvases.json, so a canvas
// comes back when the person returns to its chat. One process, no accounts.
//
// Keys: the server's own key (token.txt) and, when the start page is on, a personal
// link for each visitor. A canvas belongs to the key that made it (owner: null for the
// server's own key, else the link's id), and a key only ever reaches its own canvases.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// DATA_DIR lets the prompt tests run their own server without touching your canvases.
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(path.dirname(new URL(import.meta.url).pathname), "data");
const FILE = path.join(DATA_DIR, "canvases.json");
const MAX_EVENTS = 3000;

// Personal links: how many there can be, and how long unused ones and their canvases are kept.
export const LIMITS = { links: 3000, canvasesPerLink: 10, canvases: 2000, idleDays: 30, unusedLinkDays: 2 };
const DAY = 86400e3;

const canvases = new Map();
const images = new Map(); // image id -> source url
const links = new Map(); // link id -> { id, hash, createdAt, usedAt }; only a hash of the key is kept
const linkByHash = new Map();

const hashKey = (key) => crypto.createHash("sha256").update(key).digest("hex");
function addLink(link) {
  links.set(link.id, link);
  linkByHash.set(link.hash, link);
}
function dropLink(link) {
  links.delete(link.id);
  linkByHash.delete(link.hash);
}

function load() {
  try {
    const saved = JSON.parse(fs.readFileSync(FILE, "utf8"));
    for (const c of saved.canvases || []) canvases.set(c.id, c);
    for (const [id, url] of Object.entries(saved.images || {})) images.set(id, url);
    for (const l of saved.links || []) addLink(l);
  } catch {
    // first run
  }
}
load();

let saveTimer = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const data = { canvases: [...canvases.values()], images: Object.fromEntries(images), links: [...links.values()] };
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(data));
    fs.renameSync(FILE + ".tmp", FILE);
  }, 400);
}

export function getToken() {
  const file = path.join(DATA_DIR, "token.txt");
  try {
    return fs.readFileSync(file, "utf8").trim();
  } catch {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const token = crypto.randomBytes(12).toString("hex");
    fs.writeFileSync(file, token);
    return token;
  }
}

// A personal link keeps its newest canvases; the one used longest ago goes first.
function makeRoom(owner) {
  const leastUsed = (list) => list.reduce((a, b) => (b.updatedAt < a.updatedAt ? b : a));
  const theirs = [...canvases.values()].filter((c) => c.owner === owner);
  while (theirs.length >= LIMITS.canvasesPerLink) {
    const old = leastUsed(theirs);
    canvases.delete(old.id);
    theirs.splice(theirs.indexOf(old), 1);
  }
  const personal = [...canvases.values()].filter((c) => c.owner);
  if (canvases.size >= LIMITS.canvases && personal.length) canvases.delete(leastUsed(personal).id);
}

export function createCanvas(title, owner = null) {
  if (owner) makeRoom(owner);
  const id = "cv_" + crypto.randomBytes(5).toString("hex");
  const canvas = {
    id,
    owner,
    title: title || "Shopping canvas",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    version: 1,
    nextCard: 1,
    cards: [],
    detailOrder: [],
    view: { selection: [], inView: [], at: null },
    detailBy: {}, // detail name -> "person" | "agent": who started it
    finalists: [], // card ids, in the person's order
    pointer: { ids: [], note: null, reasons: {}, at: null },
    style: null, // style variant picked in the dev panel; null = the server default
    host: null,
    events: [],
  };
  canvases.set(id, canvas);
  logEvent(canvas, "canvas_created", { title: canvas.title });
  return canvas;
}

// Any canvas, for the server's own work (reading store pages). Tools use canvasFor.
export function getCanvas(id) {
  return canvases.get(id) || null;
}

// The canvas, only if it belongs to this key. Canvases from before links have no owner: the server's own key.
export function canvasFor(id, owner = null) {
  const c = canvases.get(id);
  return c && (c.owner || null) === owner ? c : null;
}

export function latestCanvas(owner = null) {
  let latest = null;
  for (const c of canvases.values()) if ((c.owner || null) === owner && (!latest || c.updatedAt > latest.updatedAt)) latest = c;
  return latest;
}

export function allCanvases() {
  return [...canvases.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export function touch(canvas) {
  canvas.version += 1;
  canvas.updatedAt = Date.now();
  scheduleSave();
}

export function logEvent(canvas, type, data = {}) {
  canvas.events.push({ at: Date.now(), type, ...data });
  if (canvas.events.length > MAX_EVENTS) canvas.events.splice(0, canvas.events.length - MAX_EVENTS);
  scheduleSave();
}

export function nextCardId(canvas) {
  return "c" + canvas.nextCard++;
}

export function registerImage(url) {
  const id = crypto.createHash("sha256").update(url).digest("hex").slice(0, 24);
  images.set(id, url);
  scheduleSave();
  return id;
}

export function imageSource(id) {
  return images.get(id) || null;
}

// ---------- personal links ----------

// A new link for a visitor. The key is returned once; only its hash is kept.
// Null when the server is full.
export function createLink() {
  prune();
  if (links.size >= LIMITS.links) return null;
  const key = crypto.randomBytes(16).toString("hex");
  const link = { id: "u_" + crypto.randomBytes(4).toString("hex"), hash: hashKey(key), createdAt: Date.now(), usedAt: null };
  addLink(link);
  scheduleSave();
  return { key, id: link.id };
}

// The link a key belongs to, or null.
export function findLink(key) {
  if (typeof key !== "string" || !/^[0-9a-f]{32}$/.test(key)) return null;
  return linkByHash.get(hashKey(key)) || null;
}

// Claude or ChatGPT used the link: it's kept another 30 days (saved at most once a minute).
export function useLink(link) {
  if (!link.usedAt || Date.now() - link.usedAt > 60_000) {
    link.usedAt = Date.now();
    scheduleSave();
  }
}

export function linkCount() {
  return links.size;
}

// Links unused for a while go, and with them their canvases; so do canvases left alone
// for as long. Canvases of the server's own key are never removed.
export function prune(now = Date.now()) {
  let changed = false;
  for (const l of [...links.values()]) {
    const idle = l.usedAt ? now - l.usedAt > LIMITS.idleDays * DAY : now - l.createdAt > LIMITS.unusedLinkDays * DAY;
    if (idle) {
      dropLink(l);
      changed = true;
    }
  }
  for (const c of [...canvases.values()]) {
    if (c.owner && (!links.has(c.owner) || now - c.updatedAt > LIMITS.idleDays * DAY)) {
      canvases.delete(c.id);
      changed = true;
    }
  }
  if (changed) scheduleSave();
  return changed;
}
