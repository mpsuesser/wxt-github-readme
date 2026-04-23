# wxt-github-readme

> A browser extension that adds **Copy README** buttons to every GitHub repository page.
> One click, and the repo's README is on your clipboard — ready to paste into a chat, an LLM, a terminal, a note, anywhere.

<p align="center">
  <img src="./docs/repo-header.png" alt="Copy README button in the repo header, alongside Watch, Fork, and Star" width="900" />
  <br />
  <em>A `Copy README` button in the repo header, alongside Watch / Fork / Star.</em>
</p>

<p align="center">
  <img src="./docs/readme-toolbar.png" alt="Copy icon in the README toolbar, between the edit pencil and the outline icon" width="780" />
  <br />
  <em>A copy icon in the README section's toolbar, next to the edit pencil and outline icons.</em>
</p>

Works on **Chrome, Edge, Brave, Arc, and Firefox**. Works whether you're logged in or not. No popups, no background scripts, no storage, no telemetry — just ~11 KB of content script.

---

## What it does

The extension injects two buttons onto every `https://github.com/{owner}/{repo}` page:

1. **A `Copy README` button in the repo header**, alongside `Watch` / `Fork` / `Star`.
2. **A small copy icon inside the README section's toolbar**, to the left of the edit pencil (when you're logged in) or to the left of the outline / list icon (when you're not).

Click either one and the repo's README markdown lands on your clipboard. The button briefly flashes **Copied!** in green, or an error message in red, then resets.

Under the hood it calls `GET https://api.github.com/repos/{owner}/{repo}/readme` with `Accept: application/vnd.github.raw`, so it handles `README.md`, `README.rst`, `readme.txt`, and whatever the repo's default branch is — automatically.

---

## Install from source

You'll need [Node.js](https://nodejs.org) 20+ and a Chromium-based browser or Firefox.

```sh
git clone https://github.com/mpsuesser/wxt-github-readme.git
cd wxt-github-readme
npm install
```

### Chrome / Edge / Brave / Arc

```sh
npm run build
```

Then:

1. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`, Arc: `arc://extensions`).
2. Toggle **Developer mode** on (top-right).
3. Click **Load unpacked**.
4. Select the `.output/chrome-mv3/` folder inside the cloned repo.

Navigate to any GitHub repo — the buttons appear immediately.

> **Don't delete the folder.** Unpacked extensions point at the directory on disk; if you `rm -rf .output/`, your browser will mark the extension as corrupt. When you re-run `npm run build`, hit the 🔄 reload icon on the extension's card in `chrome://extensions` afterwards.

### Firefox

```sh
npm run build:firefox
```

Then:

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `.output/firefox-mv2/manifest.json` inside the cloned repo.

> Firefox unloads temporary add-ons on every restart. Persistent install requires signing the extension through [addons.mozilla.org](https://addons.mozilla.org/).

---

## Develop

```sh
npm run dev          # launches Chrome with the extension pre-loaded + HMR
npm run dev:firefox  # same, for Firefox
```

The content script hot-reloads on save. Source is a single file: [`entrypoints/github.content.ts`](./entrypoints/github.content.ts).

---

## Permissions

The extension asks for the minimum it needs:

| Permission                          | Why                                                    |
| ----------------------------------- | ------------------------------------------------------ |
| `clipboardWrite`                    | To write the README to your clipboard on click.        |
| `host_permissions: api.github.com`  | To fetch README contents via the GitHub REST API.      |
| Matches `https://github.com/*`      | The content script runs only on github.com repo pages. |

## Rate limits

The GitHub REST API allows 60 unauthenticated requests per hour per IP. That's plenty for interactive use. If you hit the limit, the button briefly shows **Failed** with the rate-limit message — wait a minute and try again.

---

## License

[MIT](./LICENSE) — do whatever you want.

## Built with

[wxt](https://wxt.dev/) — the best web-extension framework for TypeScript.
