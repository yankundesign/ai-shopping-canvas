// The start page: where a visitor gets their own link and the steps to add it to
// Claude or ChatGPT. On when PUBLIC_LINKS=1 (render.yaml sets it). Plain HTML, no build.
// Looks like the launch assets in marketing/: a light page, a serif headline, the canvas's blue.

const REPO = "https://github.com/yankundesign/ai-shopping-canvas";
const FIRST_MESSAGE = "Find me waterproof hiking shoes under $150 and put them on the shopping canvas.";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Strict: inline styles and the small copy script only, forms post here, nothing framed.
export const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

const STYLE = `
:root { --page: #f3f4f6; --ink: #111315; --ink-2: #5a6065; --ink-3: #969ca1; --line: #e3e6e8; --blue: #2f6bff; --blue-soft: #2f6bff24;
  --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif; --serif: "Newsreader", "New York", Georgia, serif; --mono: ui-monospace, "SF Mono", Menlo, monospace; }
* { box-sizing: border-box; }
html { background: var(--page); }
body { margin: 0; font: 16px/1.55 var(--sans); color: var(--ink); -webkit-font-smoothing: antialiased; }
main { max-width: 680px; margin: 0 auto; padding: 72px 24px 56px; }
.eyebrow { display: inline-flex; align-items: center; gap: 9px; color: #6b7177; font-size: 14px; }
.eyebrow .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--blue); box-shadow: 0 0 0 3px var(--blue-soft); }
h1 { margin: 18px 0 0; font: 400 46px/1.08 var(--serif); letter-spacing: -0.02em; }
.sub { margin: 16px 0 0; font-size: 18px; color: var(--ink-2); }
.cta { margin: 32px 0 0; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 24px; border: 0; border-radius: 999px;
  background: var(--blue); color: #fff; font: 500 16px var(--sans); text-decoration: none; cursor: pointer; }
.button:hover { background: #1d5cff; }
.button.small { height: 34px; padding: 0 14px; font-size: 14px; vertical-align: middle; margin: 0 4px; }
.button.quiet { height: 34px; padding: 0 14px; background: #fff; color: var(--ink); border: 1px solid var(--line); font-size: 14px; }
.button.quiet:hover { border-color: var(--ink-3); }
:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
.note { margin: 12px 0 0; font-size: 14px; color: var(--ink-2); }
h2 { margin: 56px 0 14px; font: 400 26px/1.2 var(--serif); letter-spacing: -0.01em; }
h3 { margin: 0; font-size: 17px; font-weight: 600; }
.panel { margin: 0 0 14px; padding: 22px 24px; background: #fff; border: 1px solid rgba(17, 19, 21, 0.06); border-radius: 18px; }
.panel .meta { margin: 2px 0 14px; font-size: 14px; color: var(--ink-2); }
ol, ul { margin: 0; padding-left: 22px; }
li + li { margin-top: 8px; }
.steps { counter-reset: step; list-style: none; padding: 0; }
.steps > li { counter-increment: step; position: relative; padding-left: 34px; }
.steps > li::before { content: counter(step); position: absolute; left: 0; top: 1px; width: 22px; height: 22px; border-radius: 50%;
  background: var(--blue-soft); color: var(--blue); font: 600 12px/22px var(--sans); text-align: center; }
.copyrow { display: flex; gap: 8px; align-items: center; margin: 22px 0 0; }
.copyrow code, .quote { flex: 1; min-width: 0; padding: 11px 14px; background: #fff; border: 1px solid var(--line); border-radius: 12px; }
.copyrow code { font: 13.5px/1.4 var(--mono); overflow-x: auto; white-space: nowrap; }
.quote { font-size: 15px; }
.warn { margin: 18px 0 0; padding: 12px 14px; border-radius: 12px; background: #fff6e0; color: #5c4400; font-size: 14px; }
b.ui { font-weight: 600; }
a { color: var(--blue); }
footer { margin: 56px 0 0; padding-top: 18px; border-top: 1px solid var(--line); font-size: 14px; color: var(--ink-2); }
footer a { color: var(--ink-2); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 560px) { main { padding-top: 48px; } h1 { font-size: 36px; } .copyrow { flex-direction: column; align-items: stretch; } }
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

function page({ title, description, body, script = "", noindex = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="twitter:card" content="summary">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : ""}
<style>${STYLE}</style>
</head>
<body>
<main>
${body}
<footer><a href="${REPO}">Open source on GitHub</a> · <a href="${REPO}/issues">Report a problem</a></footer>
</main>
${script ? `<script>${script}</script>` : ""}
</body>
</html>`;
}

const KEPT = `
<h2>What's kept</h2>
<ul>
  <li>Your canvases are saved on this server, so they come back when you return to a chat. Other people with their own links can't see them.</li>
  <li>Whoever runs this server can see what happens on every canvas (the cards, your requests, what you select), to learn how people use it. Don't put personal details in your requests.</li>
  <li>No account, no email, no name. A link and its canvases are deleted after 30 days without use.</li>
</ul>`;

const DESCRIPTION = "A canvas beside the chat. Claude or ChatGPT puts product cards on it while it shops for you; you point at cards, leave requests on them and compare your finalists.";

export function renderStart() {
  return page({
    title: "Shopping Canvas",
    description: DESCRIPTION,
    body: `
<span class="eyebrow"><span class="dot"></span>Shopping Canvas · an early prototype</span>
<h1>Shop with Claude or ChatGPT on a canvas</h1>
<p class="sub">The agent puts product cards on a canvas beside the chat. You arrange them, point at the ones you mean, leave requests on them, and pull your finalists up to compare.</p>
<form class="cta" method="post" action="/links"><button class="button" type="submit">Get my link</button></form>
<p class="note">Free, no sign-up. Works in Claude on any plan, even Free, and in ChatGPT Plus on the web.</p>

<h2>How it works</h2>
<ol class="steps">
  <li><b>Get your own link.</b> It connects the canvas to your Claude or ChatGPT.</li>
  <li><b>Add it once.</b> Two clicks in Claude, a few steps in ChatGPT. The next page shows you how.</li>
  <li><b>Ask for something to buy.</b> “${esc(FIRST_MESSAGE)}” The canvas opens beside the chat.</li>
</ol>
${KEPT}`,
  });
}

export function renderYours({ base, key }) {
  const link = `${base}/mcp/${key}`;
  const addToClaude = `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent("Shopping Canvas")}&connectorUrl=${encodeURIComponent(link)}`;
  return page({
    title: "Your Shopping Canvas link",
    description: DESCRIPTION,
    noindex: true,
    script: COPY_SCRIPT,
    body: `
<span class="eyebrow"><span class="dot"></span>Shopping Canvas</span>
<h1>Your link is ready</h1>
<p class="sub">Add it to Claude or ChatGPT once. Then ask for something to buy, and the canvas opens beside the chat.</p>

<div class="copyrow"><code id="link">${esc(link)}</code><button class="button quiet" type="button" data-copy="link">Copy link</button></div>
<div class="sr" id="copy-status" aria-live="polite"></div>
<p class="warn">This link is yours. Anyone who has it can see and change your canvases, so don't post it or show it in a screenshot. Bookmark this page to find it again.</p>

<h2>Add it</h2>
<section class="panel">
  <h3>Claude</h3>
  <p class="meta">Any plan, even Free. On claude.ai or the desktop app.</p>
  <ol class="steps">
    <li>Click <a class="button small" href="${esc(addToClaude)}" target="_blank" rel="noopener noreferrer">Add to Claude</a> Claude opens with the name and link filled in.</li>
    <li>Click <b class="ui">Add</b>.</li>
    <li>Start a new chat and send the first message below. The first time, Claude asks to use Shopping Canvas: allow it.</li>
  </ol>
  <p class="note">If the form opens empty: in Claude, open <b class="ui">Customize</b>, then <b class="ui">Connectors</b>, click <b class="ui">+ Add</b>, choose <b class="ui">Add custom connector</b>, and paste your link. The Free plan has room for one connector like this.</p>
</section>
<section class="panel">
  <h3>ChatGPT</h3>
  <p class="meta">ChatGPT Plus, on chatgpt.com. Not in the phone app.</p>
  <ol class="steps">
    <li>Open <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener noreferrer">chatgpt.com/plugins</a>, click <b class="ui">+</b>, then <b class="ui">Add custom MCP server</b>.</li>
    <li>Name it <b class="ui">Shopping Canvas</b>, paste your link, and choose <b class="ui">No authentication</b>.</li>
    <li>Tick <b class="ui">I understand and want to continue</b>, click <b class="ui">Create as a plugin</b>, then install it.</li>
    <li>Start a new chat, type <b class="ui">@</b>, pick Shopping Canvas, and send the first message below.</li>
  </ol>
</section>

<h2>Your first message</h2>
<div class="copyrow"><span class="quote" id="first">${esc(FIRST_MESSAGE)}</span><button class="button quiet" type="button" data-copy="first">Copy</button></div>

<h2>Then try</h2>
<ul>
  <li>Select a few cards, click <b class="ui">+ Detail</b> and ask about them, like “Wide fit?”. It goes with your next message, so send one, even just “go”.</li>
  <li>Click <b class="ui">+ Card</b> to ask for one more, like “the same, but cheaper”.</li>
  <li>Select two or three cards and click <b class="ui">Compare</b> to see them side by side.</li>
</ul>
${KEPT}`,
  });
}

export function renderMessage({ title, text, again = true, status = "" }) {
  return page({
    title: `${title} · Shopping Canvas`,
    description: DESCRIPTION,
    noindex: true,
    body: `
<span class="eyebrow"><span class="dot"></span>Shopping Canvas${status ? ` · ${esc(status)}` : ""}</span>
<h1>${esc(title)}</h1>
<p class="sub">${esc(text)}</p>
${again ? `<p class="cta"><a class="button" href="/">Back to the start</a></p>` : ""}`,
  });
}
