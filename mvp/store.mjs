// Canvas state, kept in memory and saved to data/canvases.json, so a canvas
// comes back when the person returns to its chat. One process, no accounts.
//
// Who can reach a canvas. The server's own key (token.txt) reaches the canvases made with it
// (owner: null). Everyone else shares one public address (owner: PUBLIC), with no key: there,
// a canvas's id is what keeps it private. It is long and random, it is given only to the chat
// that made the canvas, and nothing on the public address lists canvases or picks one without
// its id. Personal links, given out before the public address, still work (owner: the link's id).

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// DATA_DIR lets the prompt tests run their own server without touching your canvases.
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(path.dirname(new URL(import.meta.url).pathname), "data");
const FILE = path.join(DATA_DIR, "canvases.json");
const MAX_EVENTS = 3000;

// How many canvases visitors can have here, and how long ones left alone are kept. Claude and
// ChatGPT call from their own servers, so visitors can't be told apart by address: the hourly
// limit on new canvases is for everyone on the public address together.
export const LIMITS = { canvasesPerLink: 10, canvases: 2000, publicPerHour: 300, idleDays: 30 };
const HOUR = 3600e3;
const DAY = 86400e3;

// The owner of canvases made on the public address. Never a link's id, which starts with "u_".
export const PUBLIC = "public";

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

const leastUsed = (list) => list.reduce((a, b) => (b.updatedAt < a.updatedAt ? b : a));

// The public address: false when there have been too many new canvases this hour, or when the
// server is full of canvases used in the last day. Filling it up never costs someone today's canvas.
function makePublicRoom(now = Date.now()) {
  const visitors = [...canvases.values()].filter((c) => c.owner);
  if (visitors.filter((c) => c.owner === PUBLIC && now - c.createdAt < HOUR).length >= LIMITS.publicPerHour) return false;
  if (canvases.size < LIMITS.canvases) return true;
  const old = visitors.length ? leastUsed(visitors) : null;
  if (!old || now - old.updatedAt < DAY) return false;
  canvases.delete(old.id);
  return true;
}

// A personal link keeps its newest canvases; the one used longest ago goes first.
function makeRoom(owner) {
  const theirs = [...canvases.values()].filter((c) => c.owner === owner);
  while (theirs.length >= LIMITS.canvasesPerLink) {
    const old = leastUsed(theirs);
    canvases.delete(old.id);
    theirs.splice(theirs.indexOf(old), 1);
  }
  const personal = [...canvases.values()].filter((c) => c.owner);
  if (canvases.size >= LIMITS.canvases && personal.length) canvases.delete(leastUsed(personal).id);
}

// Null when the public address has no room for another.
export function createCanvas(title, owner = null) {
  if (owner === PUBLIC) {
    if (!makePublicRoom()) return null;
  } else if (owner) makeRoom(owner);
  const id = "cv_" + crypto.randomBytes(16).toString("hex"); // too long to guess: on the public address it's the only key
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

// The canvas, only if it was made with this key, or on the public address for PUBLIC.
// Canvases from before links have no owner: the server's own key.
export function canvasFor(id, owner = null) {
  const c = canvases.get(id);
  return c && (c.owner || null) === owner ? c : null;
}

// The canvas used last with this key. Never on the public address: it would be a stranger's.
export function latestCanvas(owner = null) {
  if (owner === PUBLIC) return null;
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

// ---------- personal links, from before the public address ----------
// No new ones are made. The ones people added to Claude or ChatGPT work for as long as they use them.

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

// Links unused for a while go, and with them their canvases; so do canvases left alone
// for as long. Canvases of the server's own key are never removed.
export function prune(now = Date.now()) {
  let changed = false;
  for (const l of [...links.values()]) {
    if (now - (l.usedAt || l.createdAt) > LIMITS.idleDays * DAY) {
      dropLink(l);
      changed = true;
    }
  }
  for (const c of [...canvases.values()]) {
    if (c.owner && ((c.owner !== PUBLIC && !links.has(c.owner)) || now - c.updatedAt > LIMITS.idleDays * DAY)) {
      canvases.delete(c.id);
      changed = true;
    }
  }
  if (changed) scheduleSave();
  return changed;
}
