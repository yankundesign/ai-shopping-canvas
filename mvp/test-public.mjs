// The public address: anyone can open a canvas there, and nobody reaches one they weren't given.
// Runs the real server on its own port, with its own data, and calls it the way a host does.

import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "canvas-test-"));
const PORT = 8798;
const base = `http://localhost:${PORT}`;
const DAY = 86400e3;
const TOKEN = "a".repeat(24);
const LINK_KEY = "b".repeat(32); // a personal link from before the public address
const now = Date.now();

const canvas = (id, owner, updatedAt = now) => ({
  id, owner, title: id, createdAt: updatedAt, updatedAt, version: 1, nextCard: 1, cards: [], detailOrder: [], detailBy: {}, finalists: [],
  view: { selection: [], inView: [], at: null }, pointer: { ids: [], note: null, reasons: {}, at: null }, style: null, host: null, events: [],
});
fs.writeFileSync(path.join(dir, "token.txt"), TOKEN);
fs.writeFileSync(path.join(dir, "canvases.json"), JSON.stringify({
  canvases: [canvas("cv_own", null), canvas("cv_link", "u_1"), canvas("cv_public", "public"), canvas("cv_stale", "public", now - 31 * DAY)],
  images: {},
  links: [{ id: "u_1", hash: crypto.createHash("sha256").update(LINK_KEY).digest("hex"), createdAt: now - 3 * DAY, usedAt: now - DAY }],
}));

async function serve(env, check) {
  const server = spawn("node", ["server.mjs"], { cwd: HERE, env: { ...process.env, PORT: String(PORT), DATA_DIR: dir, PUBLIC_URL: "", RENDER_EXTERNAL_URL: "", PUBLIC_LINKS: "1", ...env }, stdio: ["ignore", "ignore", "inherit"] });
  try {
    for (let i = 0; ; i++) {
      try {
        await fetch(base + "/");
        break;
      } catch (e) {
        if (i > 80) throw e;
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    await check();
  } finally {
    const gone = new Promise((r) => server.once("exit", r));
    server.kill();
    await gone;
  }
}

async function rpc(at, method, params) {
  const r = await fetch(base + at, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return r.status === 200 ? (await r.json()).result : { status: r.status };
}
const call = (at, name, args = {}) => rpc(at, "tools/call", { name, arguments: args });
const OWN = `/mcp/${TOKEN}`;
const LINK = `/mcp/${LINK_KEY}`;

try {
  await serve({}, async () => {
    // Two visitors, one address.
    const a = (await call("/mcp", "open_canvas", { title: "Ann's shoes" })).structuredContent.canvas_id;
    const b = (await call("/mcp", "open_canvas", { title: "Ben's lamp" })).structuredContent.canvas_id;
    assert.match(a, /^cv_[0-9a-f]{32}$/, "an id too long to guess");
    assert.notEqual(a, b);
    assert.match((await call("/mcp", "read_canvas", { canvas_id: a })).content[0].text, /Ann's shoes/);
    assert.equal((await call("/mcp", "canvas_get", { canvas_id: a })).structuredContent.canvas.title, "Ann's shoes");

    // Without an id there's no canvas to read, never the latest one.
    const blind = await call("/mcp", "read_canvas");
    assert.ok(blind.isError);
    assert.doesNotMatch(JSON.stringify(blind), /Ann|Ben|cv_[0-9a-f]/);
    const tools = async (at) => Object.fromEntries((await rpc(at, "tools/list", {})).tools.map((t) => [t.name, t]));
    assert.deepEqual((await tools("/mcp")).read_canvas.inputSchema.required, ["canvas_id"]);
    assert.ok(!(await tools(OWN)).read_canvas.inputSchema.required?.length);

    // The public address, a personal link and the server's own key each reach only their own canvases.
    for (const [at, mine, others] of [["/mcp", "cv_public", ["cv_own", "cv_link"]], [LINK, "cv_link", ["cv_own", a]], [OWN, "cv_own", ["cv_link", a]]]) {
      assert.ok(!(await call(at, "read_canvas", { canvas_id: mine })).isError, `${at} reads ${mine}`);
      for (const id of others) for (const tool of ["read_canvas", "canvas_get"]) assert.ok((await call(at, tool, { canvas_id: id })).isError, `${at} can't ${tool} ${id}`);
    }
    // Their default canvas is still their own, though the public ones are newer.
    assert.match((await call(OWN, "read_canvas")).content[0].text, /cv_own/);
    assert.match((await call(LINK, "read_canvas")).content[0].text, /cv_link/);

    // Cleaning up at the start kept the public canvas in use and dropped the one left alone.
    assert.ok((await call("/mcp", "read_canvas", { canvas_id: "cv_stale" })).isError);

    // Opened as a page, the address says how to add it; an MCP client's event stream gets its 405.
    const text = await (await fetch(base + "/mcp")).text();
    assert.ok(text.includes(`claude mcp add --web shopping-canvas ${base}/mcp\n`));
    assert.equal((await fetch(base + "/mcp", { headers: { accept: "text/event-stream" } })).status, 405);
    assert.equal((await fetch(base + "/mcp/" + "c".repeat(32), { method: "POST", body: "{}" })).status, 404);

    const start = await (await fetch(base + "/")).text();
    assert.ok(start.includes(encodeURIComponent(`${base}/mcp`)) && start.includes(`Add the Shopping Canvas MCP: ${base}/mcp`));
    assert.ok(!start.includes(TOKEN));
    assert.equal((await fetch(`${base}/you/${LINK_KEY}`)).status, 200);
    assert.equal((await fetch(base + "/links", { method: "POST" })).status, 404);
    await new Promise((r) => setTimeout(r, 600)); // let it save
  });

  // Public canvases survive a restart. Closed to others, only the server's own key and old links work.
  await serve({ PUBLIC_LINKS: "0" }, async () => {
    assert.ok(JSON.parse(fs.readFileSync(path.join(dir, "canvases.json"), "utf8")).canvases.some((c) => c.title === "Ann's shoes"));
    assert.deepEqual(await call("/mcp", "open_canvas"), { status: 404 });
    assert.equal((await fetch(base + "/mcp")).status, 404);
    assert.ok(!(await call(OWN, "read_canvas")).isError);
  });

  // Limits, on the store itself.
  process.env.DATA_DIR = path.join(dir, "limits");
  const S = await import("./store.mjs");
  for (let i = 0; i < S.LIMITS.publicPerHour; i++) assert.ok(S.createCanvas("c", S.PUBLIC));
  assert.equal(S.createCanvas("one too many this hour", S.PUBLIC), null);
  assert.ok(S.createCanvas("mine", null), "the server's own key has no limit");
  S.allCanvases().forEach((c) => (c.createdAt -= DAY / 12)); // made two hours ago, used just now
  while (S.allCanvases().length < S.LIMITS.canvases) S.createCanvas("mine", null);
  assert.equal(S.createCanvas("full of canvases used today", S.PUBLIC), null);
  const old = S.allCanvases().find((c) => c.owner === S.PUBLIC);
  old.updatedAt -= 2 * DAY;
  assert.ok(S.createCanvas("takes the place of one left alone", S.PUBLIC));
  assert.equal(S.getCanvas(old.id), null);
  assert.equal(S.latestCanvas(S.PUBLIC), null);
  await new Promise((r) => setTimeout(r, 500)); // its last save, before the folder goes
  console.log("ok: public address");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
