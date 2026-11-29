// The start page: where a visitor gets their own link and the steps to add it to
// Claude or ChatGPT. On when PUBLIC_LINKS=1 (render.yaml sets it). Plain HTML, no build.
//
// Laid out as an open notebook: the instructions on the left page, on ruled lines; the
// canvas at work on the right page, on graph paper, with index tabs for the five scenes.
// The clips are the launch films from marketing/, cropped to the chat and the canvas
// (public/media/, served by server.mjs).

const REPO = "https://github.com/yankundesign/ai-shopping-canvas";
const FIRST_MESSAGE = "Find me waterproof hiking shoes under $150 and put them on the shopping canvas.";

// The five scenes, in the order they play. Lines are the films' own headlines.
const SCENES = [
  { id: "deal", tab: "Ask", line: "Shop on a canvas, not in a thread." },
  { id: "point", tab: "Point", line: "Say “these”. It knows which." },
  { id: "request", tab: "Request", line: "Leave a request. It gets filled." },
  { id: "finalists", tab: "Compare", line: "Pull your favourites up to compare." },
  { id: "craft", tab: "Arrange", line: "Cards that answer the hand." },
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Strict: inline styles and the page's own script, media from here, forms post here, nothing framed.
export const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

const STYLE = `
:root {
  --paper: #fbfbf8; --desk: #f3f4ef; --grid: rgba(17, 19, 21, 0.055); --rule: #e6e7e1; --line: #e3e4de;
  --ink: #111315; --ink-2: #565c61; --ink-3: #8d9297; --blue: #2f6bff; --blue-soft: #2f6bff24;
  --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
  --serif: "Newsreader", ui-serif, "New York", Georgia, serif;
  --mono: ui-monospace, "SF Mono", Menlo, monospace;
  --row: 30px;
}
* { box-sizing: border-box; }
html { background: var(--desk); }
body { margin: 0; color: var(--ink); font: 15px/1.6 var(--serif); -webkit-font-smoothing: antialiased; }
a { color: var(--blue); }
:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.spread { display: grid; grid-template-columns: minmax(420px, 40%) 1fr; grid-template-rows: 1fr auto; grid-template-areas: "main reel" "foot reel"; min-height: 100vh; }

/* left page */
.left { grid-area: main; padding: 26px 48px 0; background: var(--paper); border-right: 1px solid var(--line); }
.crumb { font: 12px/1 var(--mono); color: var(--ink-3); letter-spacing: 0.01em; }
.crumb b { font-weight: 400; color: var(--ink-2); }
.body { padding: 44px 0 36px; max-width: 520px; }
h1 { margin: 0; font: 400 34px/1.12 var(--serif); letter-spacing: -0.015em; }
.lede { margin: 16px 0 0; color: var(--ink-2); }
.cta { margin: 26px 0 0; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.button { display: inline-flex; align-items: center; justify-content: center; height: 42px; padding: 0 22px; border: 0; border-radius: 999px;
  background: var(--blue); color: #fff; font: 500 15px var(--sans); text-decoration: none; cursor: pointer; }
.button:hover { background: #1d5cff; }
.button.small { height: 26px; padding: 0 12px; font-size: 13px; vertical-align: 1px; margin: 0 3px; }
.button.quiet { height: 34px; padding: 0 14px; background: #fff; color: var(--ink); border: 1px solid var(--line); font-size: 13px; }
.button.quiet:hover { border-color: var(--ink-3); }
.fine { font: 13px/1.5 var(--sans); color: var(--ink-2); }
.fine.after { margin: 12px 0 0; }

.label { display: block; margin: 40px 0 0; padding-bottom: 7px; border-bottom: 1px solid var(--ink); font: 11px/1 var(--mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink); }
.label span { color: var(--ink-3); }
/* Notebook lines: every line of text sits on a rule. */
.ruled { margin: 0; padding: 0; list-style: none; line-height: var(--row);
  background: repeating-linear-gradient(to bottom, transparent 0, transparent calc(var(--row) - 1px), var(--rule) calc(var(--row) - 1px), var(--rule) var(--row)); }
.ruled li { position: relative; padding-left: 28px; }
ol.ruled { counter-reset: n; }
ol.ruled li { counter-increment: n; }
ol.ruled li::before { content: counter(n) "."; position: absolute; left: 0; font: 12px/var(--row) var(--mono); color: var(--ink-3); }
ul.ruled li::before { content: "–"; position: absolute; left: 2px; color: var(--ink-3); }
.ruled .note { padding-left: 28px; font: 13px/var(--row) var(--sans); color: var(--ink-2); }
b.ui { font: 500 14px var(--sans); }

.linkrow { margin: 24px 0 0; display: flex; gap: 8px; align-items: center; }
.linkrow code { flex: 1; min-width: 0; padding: 9px 12px; background: #fff; border: 1px solid var(--line); border-radius: 10px; font: 12.5px/1.45 var(--mono); word-break: break-all; }
.warn { margin: 10px 0 0; padding: 10px 12px; border-radius: 10px; background: #fbf3df; color: #5c4400; font: 13px/1.5 var(--sans); }

/* the hand-written note that points across to the right page */
.aside-note { display: flex; align-items: flex-end; justify-content: flex-end; gap: 6px; margin: 22px -24px 0 0; font: italic 17px/1.2 var(--serif); color: var(--ink-2); }
.aside-note svg { flex: none; overflow: visible; }

.foot { grid-area: foot; padding: 0 48px 24px; background: var(--paper); border-right: 1px solid var(--line); }
.foot-in { display: flex; flex-direction: column; gap: 8px; padding-top: 14px; border-top: 1px solid var(--line); }
.foot nav { font: 11px/1 var(--mono); letter-spacing: 0.06em; text-transform: uppercase; }
.foot nav a { color: var(--ink-2); text-decoration: none; }
.foot nav a:hover { color: var(--ink); text-decoration: underline; }
.foot p { margin: 0; font: 12px/1.5 var(--sans); color: var(--ink-3); max-width: 520px; }

/* right page */
.right { grid-area: reel; position: sticky; top: 0; align-self: start; height: 100vh; min-height: 520px; overflow: hidden;
  background-color: var(--desk);
  background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 28px 28px; background-position: -1px -1px; }
.holes { position: absolute; left: 14px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: space-evenly; }
.holes i { width: 9px; height: 9px; border-radius: 50%; background: #e2e3dd; box-shadow: inset 0 1px 1px rgba(17, 19, 21, 0.18); }
.stage { position: absolute; inset: 48px 68px 60px 44px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; }
.clip { margin: 0; width: 100%; max-width: 1180px; aspect-ratio: 1320 / 618; padding: 8px; background: #fff; border-radius: 14px;
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.06), 0 22px 48px -24px rgba(17, 19, 21, 0.28); }
.clip video { display: block; width: 100%; height: 100%; border-radius: 8px; background: var(--desk); object-fit: cover; }
.caption { margin: 0; display: flex; align-items: baseline; gap: 12px; }
.caption .n { font: 11px/1 var(--mono); color: var(--ink-3); letter-spacing: 0.04em; }
.caption .line { font: italic 18px/1.3 var(--serif); color: var(--ink); }
.tabs { position: absolute; right: 0; top: 64px; display: flex; flex-direction: column; gap: 6px; }
.tabs button { writing-mode: vertical-rl; padding: 14px 7px 14px 9px; border: 0; border-radius: 7px 0 0 7px; cursor: pointer;
  font: 10.5px/1 var(--mono); letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.55; transform: translateX(4px); transition: transform 0.2s, opacity 0.2s; }
.tabs button:hover { opacity: 0.85; }
.tabs button[aria-pressed="true"] { opacity: 1; transform: none; }
.tabs button:nth-child(1) { background: #f4dcab; color: #6b4a0c; }
.tabs button:nth-child(2) { background: #f2d0d9; color: #6e2a3e; }
.tabs button:nth-child(3) { background: #d3e5c8; color: #2f5418; }
.tabs button:nth-child(4) { background: #cfdcf2; color: #1d3f75; }
.tabs button:nth-child(5) { background: #ded5f0; color: #43327a; }
.rfoot { position: absolute; left: 44px; right: 68px; bottom: 22px; display: flex; justify-content: space-between; align-items: center;
  font: 10.5px/1 var(--mono); letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-3); }
.rfoot .step { display: flex; align-items: center; gap: 10px; }
.rfoot button { border: 0; background: none; padding: 4px 6px; color: var(--ink-2); font: 14px/1 var(--mono); cursor: pointer; border-radius: 4px; }
.rfoot button:hover { background: rgba(17, 19, 21, 0.06); }

@media (max-width: 960px) {
  .spread { grid-template-columns: 1fr; grid-template-rows: auto; grid-template-areas: "main" "reel" "foot"; }
  .left { border-right: 0; border-bottom: 1px solid var(--line); padding: 22px 22px 0; }
  .foot { border-right: 0; border-top: 1px solid var(--line); padding: 18px 22px 24px; }
  .foot-in { border-top: 0; padding-top: 0; }
  .body { padding: 32px 0 28px; }
  .aside-note { display: none; }
  .right { position: relative; height: auto; min-height: 0; padding: 28px 18px 24px; }
  .holes { display: none; }
  .stage { position: static; }
  .tabs { position: static; flex-direction: row; flex-wrap: wrap; justify-content: center; margin-top: 4px; }
  .tabs button { writing-mode: horizontal-tb; transform: none; border-radius: 7px; padding: 8px 10px; }
  .rfoot { position: static; margin-top: 18px; }
}
@media (max-width: 560px) { .rfoot > span:first-child { display: none; } .rfoot { justify-content: center; } h1 { font-size: 30px; } .linkrow { flex-direction: column; align-items: stretch; } .caption { flex-direction: column; align-items: center; gap: 6px; text-align: center; } }
`;

// Plays the scenes in turn; a tab or the arrows jump to one. With reduced motion nothing
// plays on its own: the first frame shows, with controls.
const REEL_SCRIPT = `
const scenes = ${JSON.stringify(SCENES)};
const v = document.getElementById("clip");
const tabs = [...document.querySelectorAll(".tabs button")];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let at = 0;
function show(n, play) {
  at = (n + scenes.length) % scenes.length;
  const s = scenes[at];
  v.poster = "/media/" + s.id + ".jpg";
  v.src = "/media/" + s.id + ".mp4";
  tabs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === at)));
  document.getElementById("clip-n").textContent = String(at + 1).padStart(2, "0") + " / " + String(scenes.length).padStart(2, "0");
  document.getElementById("clip-line").textContent = s.line;
  document.getElementById("clip-tab").textContent = s.tab;
  if (play) v.play().catch(() => {});
}
tabs.forEach((t, k) => t.addEventListener("click", () => show(k, true)));
document.getElementById("prev").addEventListener("click", () => show(at - 1, !still));
document.getElementById("next").addEventListener("click", () => show(at + 1, !still));
v.addEventListener("ended", () => { if (!still) show(at + 1, true); });
if (still) v.controls = true; else v.play().catch(() => {});
`;

const COPY_SCRIPT = `
document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
  const el = document.getElementById(b.dataset.copy);
  const label = b.dataset.label || (b.dataset.label = b.textContent);
  const say = (text) => {
    b.textContent = text;
    document.getElementById("copy-status").textContent = text;
    clearTimeout(b.t);
    b.t = setTimeout(() => (b.textContent = label), 2500);
  };
  try { await navigator.clipboard.writeText(el.textContent.trim()); say("Copied"); return; } catch {}
  // Some browsers refuse the clipboard: select the text instead, and copy it the old way if allowed.
  const range = document.createRange();
  range.selectNodeContents(el);
  getSelection().removeAllRanges();
  getSelection().addRange(range);
  let copied = false;
  try { copied = document.execCommand("copy"); } catch {}
  say(copied ? "Copied" : "Press ⌘C or Ctrl-C");
}));
`;

// A loose pencil arrow, curving down and across to the right page.
const ARROW = `<svg width="74" height="40" viewBox="0 0 74 40" aria-hidden="true"><path d="M3 6 C 22 2, 44 6, 56 20 S 66 34, 70 34" fill="none" stroke="#565c61" stroke-width="1.3" stroke-linecap="round"/><path d="M62 29 L70.5 34.2 L62.5 38" fill="none" stroke="#565c61" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const RIGHT_PAGE = `
<aside class="right" aria-label="The canvas at work">
  <div class="holes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
  <div class="stage">
    <figure class="clip"><video id="clip" muted playsinline preload="auto" poster="/media/${SCENES[0].id}.jpg" src="/media/${SCENES[0].id}.mp4" aria-label="A recording of the canvas beside a chat"></video></figure>
    <p class="caption"><span class="n" id="clip-n">01 / 0${SCENES.length}</span><span class="line" id="clip-line">${esc(SCENES[0].line)}</span></p>
  </div>
  <nav class="tabs" aria-label="Scenes">${SCENES.map((s, i) => `<button type="button" aria-pressed="${i === 0}">${esc(s.tab)}</button>`).join("")}</nav>
  <div class="rfoot"><span>Shopping canvas · Claude and ChatGPT</span><span class="step"><button type="button" id="prev" aria-label="Previous scene">‹</button><span id="clip-tab">${esc(SCENES[0].tab)}</span><button type="button" id="next" aria-label="Next scene">›</button></span></div>
</aside>`;

const FOOT = `
<footer class="foot"><div class="foot-in">
  <nav><a href="${REPO}">Open source on GitHub</a> · <a href="${REPO}/issues">Report a problem</a></nav>
  <p>Your canvases are private to your link. Whoever runs this server can see them, to learn how people use the canvas. A link and its canvases are deleted after 30 days without use.</p>
</div></footer>`;

const DESCRIPTION = "A canvas beside the chat. Claude or ChatGPT puts product cards on it while it shops for you; you point at cards, leave requests on them and compare your finalists.";

function page({ title, body, script = "", noindex = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(DESCRIPTION)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(DESCRIPTION)}">
<meta name="twitter:card" content="summary">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : ""}
<style>${STYLE}</style>
</head>
<body>
<div class="spread">
  <main class="left">
    <div class="crumb"><b>yankundesign</b> / shopping canvas</div>
    <div class="body">${body}</div>
  </main>
  ${RIGHT_PAGE}
  ${FOOT}
</div>
<script>${REEL_SCRIPT}${script}</script>
</body>
</html>`;
}

export function renderStart() {
  return page({
    title: "Shopping Canvas",
    body: `
<h1>Shop with Claude or ChatGPT on a canvas</h1>
<p class="lede">The agent puts product cards on a canvas beside the chat. You arrange them, point at the ones you mean, leave requests on them, and pull your finalists up to compare.</p>
<form class="cta" method="post" action="/links"><button class="button" type="submit">Get my link</button><span class="fine">Free, no sign-up.</span></form>

<span class="label">How it works</span>
<ol class="ruled">
  <li>Get your own link. It connects the canvas to your Claude or ChatGPT.</li>
  <li>Add it once: two clicks in Claude, a few steps in ChatGPT.</li>
  <li>Ask for something to buy: “${esc(FIRST_MESSAGE)}”</li>
  <li>The canvas opens beside the chat.</li>
</ol>
<p class="fine after">Works in Claude on any plan, even Free, and in ChatGPT Plus on the web.</p>
<div class="aside-note">watch it shop ${ARROW}</div>`,
  });
}

export function renderYours({ base, key }) {
  const link = `${base}/mcp/${key}`;
  const addToClaude = `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent("Shopping Canvas")}&connectorUrl=${encodeURIComponent(link)}`;
  return page({
    title: "Your Shopping Canvas link",
    noindex: true,
    script: COPY_SCRIPT,
    body: `
<h1>Your link is ready</h1>
<p class="lede">Add it to Claude or ChatGPT once. Then ask for something to buy, and the canvas opens beside the chat.</p>
<div class="linkrow"><code id="link">${esc(link)}</code><button class="button quiet" type="button" data-copy="link">Copy link</button></div>
<div class="sr" id="copy-status" aria-live="polite"></div>
<p class="warn">This link is yours. Anyone who has it can see and change your canvases, so don't post it or show it in a screenshot. Bookmark this page to find it again.</p>

<span class="label">In Claude <span>· any plan, even Free</span></span>
<ol class="ruled">
  <li>Click <a class="button small" href="${esc(addToClaude)}" target="_blank" rel="noopener noreferrer">Add to Claude</a> Claude opens with the name and link filled in.</li>
  <li>Click <b class="ui">Add</b>.</li>
  <li>Start a new chat and ask: “${esc(FIRST_MESSAGE)}” The first time, Claude asks to use Shopping Canvas: allow it.</li>
</ol>
<p class="fine after">If the form opens empty: in Claude, open <b class="ui">Customize</b>, then <b class="ui">Connectors</b>, click <b class="ui">+ Add</b>, choose <b class="ui">Add custom connector</b>, and paste your link. The Free plan has room for one connector like this.</p>

<span class="label">In ChatGPT <span>· Plus, on chatgpt.com, not the phone app</span></span>
<ol class="ruled">
  <li>Open <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener noreferrer">chatgpt.com/plugins</a>, click <b class="ui">+</b>, then <b class="ui">Add custom MCP server</b>.</li>
  <li>Name it <b class="ui">Shopping Canvas</b>, paste your link, and choose <b class="ui">No authentication</b>.</li>
  <li>Tick <b class="ui">I understand and want to continue</b>, click <b class="ui">Create as a plugin</b>, then install it.</li>
  <li>Start a new chat, type <b class="ui">@</b>, pick Shopping Canvas, and ask for something to buy.</li>
</ol>

<span class="label">Then try</span>
<ul class="ruled">
  <li>Select a few cards, click <b class="ui">+ Detail</b> and ask about them, like “Wide fit?”. It goes with your next message, so send one, even just “go”.</li>
  <li>Click <b class="ui">+ Card</b> to ask for one more, like “the same, but cheaper”.</li>
  <li>Select two or three cards and click <b class="ui">Compare</b> to see them side by side.</li>
</ul>
<div class="aside-note">see each one ${ARROW}</div>`,
  });
}

export function renderMessage({ title, text, again = true }) {
  return page({
    title: `${title} · Shopping Canvas`,
    noindex: true,
    body: `
<h1>${esc(title)}</h1>
<p class="lede">${esc(text)}</p>
${again ? `<p class="cta"><a class="button" href="/">Back to the start</a></p>` : ""}`,
  });
}
