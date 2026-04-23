# wxt-github-readme

A tiny browser extension that adds **Copy README** buttons to every GitHub repository page. One click copies the repo's README to your clipboard — ready to paste into a chat, an LLM, a terminal, a note, anywhere.

Works on Chrome, Edge, Brave, and Firefox. Works whether or not you're logged in.

## What it does

It injects two buttons onto every `https://github.com/{owner}/{repo}` page:

1. **A "Copy README" button in the repo header**, next to `Watch` / `Fork` / `Star`.
2. **A copy icon in the README section's toolbar**, immediately to the left of the edit pencil (logged in) or outline/list icon (logged out).

Click either one and the full README markdown lands on your clipboard. The button flashes **Copied!** (green) or an error message (red) for ~2 seconds, then resets.

Under the hood it calls `GET https://api.github.com/repos/{owner}/{repo}/readme` with `Accept: application/vnd.github.raw`, so it handles `README.md`, `README.rst`, `readme.txt`, and whatever the repo's default branch is called — automatically.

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

Then in your browser:

1. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`, Arc: `arc://extensions`).
2. Toggle **Developer mode** on (top-right).
3. Click **Load unpacked**.
4. Select the `.output/chrome-mv3/` folder inside the cloned repo.

Navigate to any GitHub repo — the buttons should appear immediately.

> **Don't delete the folder.** Unpacked extensions point at the directory on disk; if you `rm -rf .output/`, Chrome will mark the extension as corrupt. If you re-run `npm run build`, hit the 🔄 reload icon on the extension's card afterwards.

### Firefox

```sh
npm run build:firefox
```

Then in Firefox:

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `.output/firefox-mv2/manifest.json` inside the cloned repo.

> Firefox unpacks temporary add-ons on every restart. For a persistent install you'd need to sign the extension through [addons.mozilla.org](https://addons.mozilla.org/).

## Develop

```sh
npm run dev          # launches Chrome with the extension pre-loaded + HMR
npm run dev:firefox  # same, for Firefox
```

The content script auto-reloads on save. Source lives in `entrypoints/github.content.ts` — a single file, no build config to worry about.

## Permissions

The extension requests the minimum it needs:

| Permission                          | Why                                                     |
| ----------------------------------- | ------------------------------------------------------- |
| `clipboardWrite`                    | To write the README to your clipboard on click.         |
| `host_permissions: api.github.com`  | To fetch README contents via the GitHub REST API.       |
| Matches `https://github.com/*`      | The content script runs only on github.com repo pages.  |

No background script. No popup. No storage. No telemetry. It's ~11 KB of JavaScript doing one obvious thing.

## Rate limits

The GitHub REST API allows 60 unauthenticated requests per hour per IP. That's plenty for interactive use. If you hit the limit, the button briefly shows **Failed** with the rate-limit message — wait a minute and try again.

## License

[MIT](./LICENSE) — do whatever you want.

## Built with

- [wxt](https://wxt.dev/) — the best web-extension framework for TypeScript, hands down.
