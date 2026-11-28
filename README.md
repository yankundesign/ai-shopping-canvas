# Shopping Canvas

A canvas beside the chat that an AI agent fills with product cards while it shops for you. You arrange the cards, point at them by selecting, leave requests for the agent ("Wide fit?", "one more, but cheaper"), and pull finalists up to compare side by side. The agent sees what you selected and answers on the cards.

It is one MCP server with one MCP App, built for Claude and ChatGPT. It's an early prototype, made to answer one question: with a canvas beside the chat, do people point and leave requests instead of writing prompts?

## Try it

You need [Node.js](https://nodejs.org) 22 or later.

```bash
git clone https://github.com/yankundesign/ai-shopping-canvas.git
```

```bash
cd ai-shopping-canvas/mvp && npm install && npm start
```

The server prints three local links. **Dev host** shows a canvas with a fake agent, so you can try every interaction without Claude or ChatGPT.

To use it in Claude or ChatGPT, the server needs a public address: a free [Cloudflare quick tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) for a session, or a host such as Render for a link that lasts (paid). The steps are in [mvp/README.md](mvp/README.md).

## Run your own copy

There are no accounts. Each person runs their own server and adds it to their own Claude or ChatGPT.

- **The connector URL is a password.** The key in it lets anyone read and change every canvas on your server and see its report. Don't post it, show it in a screenshot or paste it into an issue.
- **To change the key**, stop the server, delete `mvp/data/token.txt` (`/var/data/token.txt` on Render), start it again and add the connector again.
- **Don't share one server with people you don't know.** Everyone with the link sees every canvas on it.
- **A tunnel makes your computer's server reachable from the internet** while it runs. Stop it when you're done.
- **The server reads the store pages the agent links to**, for photos and prices. It refuses addresses on your own computer and private network.
- **A store page can try to give the agent instructions.** Only its price and a short store name reach the agent, which leaves a page little room, but not none. Keep that in mind if the same chat has connectors that can act for you, such as email.

## What's here

- [mvp/](mvp/): the canvas and its server. Start here.
- [tech-test/](tech-test/): the first technical test, kept for reference. Only its store-page reader has been updated since, to match `mvp/`. To try the canvas, use `mvp/`.
- [PROJECT_BRIEF.md](PROJECT_BRIEF.md), [MVP_SCOPE.md](MVP_SCOPE.md), [CANVAS_INTERACTIONS.md](CANVAS_INTERACTIONS.md), [JOURNEY_HIKING_SHOES.md](JOURNEY_HIKING_SHOES.md): the idea and the design.
- [reports/](reports/) and [research_notes/](research_notes/): the research behind it. [archive/](archive/): earlier drafts.

## Security

If you find a security problem, please don't open a public issue. Use **Report a vulnerability** on the repo's Security tab.

## License

[MIT](LICENSE).
