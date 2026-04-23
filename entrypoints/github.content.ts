import { defineContentScript } from '#imports';

const TOP_BUTTON_ID = 'wxt-copy-readme-button';
const INLINE_BUTTON_ID = 'wxt-copy-readme-inline-button';

type RepoRef = { owner: string; repo: string };

/**
 * GitHub path prefixes that look like `/foo/bar` but are NOT a user/repo page.
 * Used to filter out non-repo two-segment URLs.
 */
const NON_REPO_OWNER_SEGMENTS = new Set([
	'settings',
	'notifications',
	'marketplace',
	'pulls',
	'issues',
	'search',
	'codespaces',
	'explore',
	'topics',
	'trending',
	'collections',
	'events',
	'sponsors',
	'organizations',
	'orgs',
	'new',
	'login',
	'logout',
	'signup',
	'join',
	'sessions',
	'account',
	'dashboard',
	'home',
	'about',
	'contact',
	'pricing',
	'features',
	'security',
	'enterprise',
	'customer-stories',
	'readme',
	'site'
]);

function parseRepoFromUrl(url: URL): RepoRef | null {
	if (url.hostname !== 'github.com') return null;
	const parts = url.pathname.split('/').filter(Boolean);
	if (parts.length < 2) return null;
	const [owner, repo] = parts;
	if (NON_REPO_OWNER_SEGMENTS.has(owner.toLowerCase())) return null;
	if (!repo || repo.startsWith('.')) return null;
	return { owner, repo };
}

async function fetchReadme({ owner, repo }: RepoRef): Promise<string> {
	const res = await fetch(
		`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`,
		{
			headers: {
				Accept: 'application/vnd.github.raw',
				'X-GitHub-Api-Version': '2022-11-28'
			}
		}
	);
	if (res.status === 404) {
		throw new Error('This repository has no README.');
	}
	if (res.status === 403) {
		throw new Error(
			'GitHub API rate limit reached. Try again in a minute.'
		);
	}
	if (!res.ok) {
		throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
	}
	return await res.text();
}

async function copyToClipboard(text: string): Promise<void> {
	// Works on github.com because it's a secure (https) context and the call
	// is triggered by a user gesture (button click).
	await navigator.clipboard.writeText(text);
}

/* -------------------------------------------------------------------------- */
/*  Shared click handler                                                       */
/* -------------------------------------------------------------------------- */

type FeedbackHooks = {
	onStart: () => void;
	onSuccess: () => void;
	onError: (message: string) => void;
	onReset: () => void;
};

function attachCopyHandler(
	button: HTMLButtonElement,
	repo: RepoRef,
	hooks: FeedbackHooks
) {
	let resetTimer: number | undefined;
	button.addEventListener('click', async () => {
		if (button.disabled) return;
		button.disabled = true;
		hooks.onStart();
		try {
			const readme = await fetchReadme(repo);
			await copyToClipboard(readme);
			hooks.onSuccess();
		} catch (err) {
			const message =
				err instanceof Error ? err.message : 'Failed to copy README.';
			console.error('[wxt-github-readme]', err);
			hooks.onError(message);
		} finally {
			button.disabled = false;
			if (resetTimer) window.clearTimeout(resetTimer);
			resetTimer = window.setTimeout(hooks.onReset, 1800);
		}
	});
}

/* -------------------------------------------------------------------------- */
/*  SVG icons                                                                  */
/* -------------------------------------------------------------------------- */

const ICON_COPY = `
<svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16" style="fill: currentColor; vertical-align: text-bottom;">
  <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"></path>
  <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"></path>
</svg>`.trim();

const ICON_CHECK = `
<svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16" style="fill: currentColor; vertical-align: text-bottom;">
  <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"></path>
</svg>`.trim();

const ICON_X = `
<svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16" style="fill: currentColor; vertical-align: text-bottom;">
  <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"></path>
</svg>`.trim();

/* -------------------------------------------------------------------------- */
/*  Top-of-page button (next to Watch / Fork / Star)                           */
/* -------------------------------------------------------------------------- */

function findActionsContainer(): HTMLElement | null {
	const legacy = document.querySelector<HTMLElement>('ul.pagehead-actions');
	if (legacy) return legacy;

	const anchors: (Element | null)[] = [
		document.querySelector('form[action$="/star"]'),
		document.querySelector('form[action*="/unstar"]'),
		document.querySelector('a[href$="/fork"]'),
		document.querySelector('[data-hotkey="f"]'),
		document.querySelector('[aria-label^="Watch"]'),
		document.querySelector('[aria-label^="Unwatch"]')
	];

	for (const el of anchors) {
		if (!el) continue;
		let node: HTMLElement | null = el.parentElement;
		while (node && node !== document.body) {
			if (node.childElementCount >= 2) {
				const style = window.getComputedStyle(node);
				if (
					style.display === 'flex' ||
					style.display === 'inline-flex' ||
					node.tagName === 'UL'
				) {
					return node;
				}
			}
			node = node.parentElement;
		}
	}
	return null;
}

function buildTopButton(repo: RepoRef): HTMLButtonElement {
	const button = document.createElement('button');
	button.id = TOP_BUTTON_ID;
	button.type = 'button';
	button.dataset.repo = `${repo.owner}/${repo.repo}`;
	button.setAttribute('aria-label', 'Copy README to clipboard');
	button.title = `Copy ${repo.owner}/${repo.repo} README to clipboard`;

	button.style.cssText = [
		'display: inline-flex',
		'align-items: center',
		'gap: 6px',
		'height: 28px',
		'padding: 0 12px',
		'margin-right: 8px',
		'font: 500 12px/20px -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
		'color: var(--button-default-fgColor-rest, var(--color-btn-text, #1f2328))',
		'background: var(--button-default-bgColor-rest, var(--color-btn-bg, #f6f8fa))',
		'border: 1px solid var(--button-default-borderColor-rest, var(--color-btn-border, rgba(31, 35, 40, 0.15)))',
		'border-radius: 6px',
		'cursor: pointer',
		'user-select: none',
		'white-space: nowrap'
	].join(';');

	button.innerHTML = `${ICON_COPY}<span data-label>Copy README</span>`;

	button.addEventListener('mouseenter', () => {
		button.style.background =
			'var(--button-default-bgColor-hover, var(--color-btn-hover-bg, #f3f4f6))';
	});
	button.addEventListener('mouseleave', () => {
		button.style.background =
			'var(--button-default-bgColor-rest, var(--color-btn-bg, #f6f8fa))';
	});

	const labelEl = button.querySelector<HTMLSpanElement>('[data-label]');
	const setLabel = (text: string, color?: string) => {
		if (labelEl) labelEl.textContent = text;
		button.style.color =
			color ??
			'var(--button-default-fgColor-rest, var(--color-btn-text, #1f2328))';
	};

	attachCopyHandler(button, repo, {
		onStart: () => setLabel('Copying…'),
		onSuccess: () =>
			setLabel(
				'Copied!',
				'var(--fgColor-success, var(--color-success-fg, #1a7f37))'
			),
		onError: (message) =>
			setLabel(
				message.length > 40 ? 'Failed' : message,
				'var(--fgColor-danger, var(--color-danger-fg, #cf222e))'
			),
		onReset: () => setLabel('Copy README')
	});

	return button;
}

function injectTopButton(container: HTMLElement, repo: RepoRef) {
	const existing = document.getElementById(TOP_BUTTON_ID);
	if (existing?.dataset.repo === `${repo.owner}/${repo.repo}`) return;
	existing?.remove();

	const button = buildTopButton(repo);
	if (container.tagName === 'UL') {
		const li = document.createElement('li');
		li.appendChild(button);
		container.prepend(li);
	} else {
		container.prepend(button);
	}
}

/* -------------------------------------------------------------------------- */
/*  Inline button inside the README box (next to the edit pencil icon)         */
/* -------------------------------------------------------------------------- */

/**
 * Find the README section container. Prefers the stable legacy `#readme`
 * id, but falls back to walking up from `article.markdown-body` so we still
 * work on newer tabbed layouts where the id may differ.
 */
function findReadmeSection(): HTMLElement | null {
	const byId = document.getElementById('readme');
	if (byId) return byId;

	const body = document.querySelector<HTMLElement>('article.markdown-body');
	if (!body) return null;

	// Walk up until we find a container that also holds toolbar icons
	// (buttons/links outside the markdown body itself).
	let node: HTMLElement | null = body.parentElement;
	while (node && node !== document.body) {
		const hasToolbar = Array.from(node.querySelectorAll('button, a')).some(
			(el) =>
				!el.closest('article.markdown-body, .markdown-body') &&
				el.getAttribute('role') !== 'tab'
		);
		if (hasToolbar) return node;
		node = node.parentElement;
	}
	return body.parentElement;
}

/**
 * Locate the element in the README box toolbar that we should sit
 * immediately to the left of.
 *
 * Preference order:
 *   1. Edit pencil (logged-in users with write access).
 *   2. Outline / TOC toggle — by aria-label, or by its octicon SVG class.
 *   3. The rightmost action button in the toolbar (defensive fallback).
 */
function findReadmeToolbarAnchor(): HTMLElement | null {
	const section = findReadmeSection();
	if (!section) return null;

	// Collect every button/link in the README section that is (a) not inside
	// the rendered markdown content and (b) not a tab (README / MIT license
	// tabs on newer layouts).
	const candidates: HTMLElement[] = [];
	for (const el of section.querySelectorAll<HTMLElement>('button, a')) {
		if (el.closest('article.markdown-body, .markdown-body')) continue;
		if (el.getAttribute('role') === 'tab') continue;
		if (el.hasAttribute('aria-selected')) continue;
		candidates.push(el);
	}
	if (candidates.length === 0) return null;

	const labelOf = (el: HTMLElement) =>
		(el.getAttribute('aria-label') ?? '').toLowerCase();

	// 1. Edit pencil.
	const edit = candidates.find(
		(el) =>
			labelOf(el).includes('edit') ||
			(el.getAttribute('href') ?? '').includes('/edit/')
	);
	if (edit) return edit;

	// 2. Outline / table-of-contents toggle.
	const outline = candidates.find((el) => {
		const label = labelOf(el);
		return (
			label.includes('outline') ||
			label.includes('table of contents') ||
			label.includes('symbol')
		);
	});
	if (outline) return outline;

	// 3. A button containing a list / rows / three-bars octicon.
	const iconMatch = candidates.find((el) =>
		el.querySelector(
			'.octicon-list-unordered, .octicon-three-bars, .octicon-rows'
		)
	);
	if (iconMatch) return iconMatch;

	// 4. Fallback: the rightmost toolbar button we found.
	return candidates[candidates.length - 1];
}

// One-time debug message so the user can verify injection in devtools.
let loggedMissingAnchor = false;
function logMissingAnchorOnce() {
	if (loggedMissingAnchor) return;
	loggedMissingAnchor = true;
	console.info(
		'[wxt-github-readme] README toolbar anchor not found. ' +
			'If a README is visible on this page, please file a bug with the repo URL.'
	);
}

function buildInlineButton(repo: RepoRef): HTMLButtonElement {
	const button = document.createElement('button');
	button.id = INLINE_BUTTON_ID;
	button.type = 'button';
	button.dataset.repo = `${repo.owner}/${repo.repo}`;
	button.setAttribute('aria-label', 'Copy README to clipboard');
	button.title = 'Copy README to clipboard';

	// Icon-only button sized to match the adjacent edit/outline icon buttons.
	button.style.cssText = [
		'display: inline-flex',
		'align-items: center',
		'justify-content: center',
		'width: 32px',
		'height: 32px',
		'padding: 0',
		'margin-right: 4px',
		'color: var(--fgColor-muted, var(--color-fg-muted, #59636e))',
		'background: transparent',
		'border: 0',
		'border-radius: 6px',
		'cursor: pointer',
		'user-select: none',
		'vertical-align: middle'
	].join(';');

	button.innerHTML = ICON_COPY;

	button.addEventListener('mouseenter', () => {
		button.style.background =
			'var(--bgColor-neutral-muted, var(--color-neutral-subtle, rgba(208, 215, 222, 0.32)))';
	});
	button.addEventListener('mouseleave', () => {
		button.style.background = 'transparent';
	});

	const setIcon = (svg: string, color?: string) => {
		button.innerHTML = svg;
		button.style.color =
			color ?? 'var(--fgColor-muted, var(--color-fg-muted, #59636e))';
	};

	attachCopyHandler(button, repo, {
		onStart: () => {
			/* keep icon; brief state */
		},
		onSuccess: () =>
			setIcon(
				ICON_CHECK,
				'var(--fgColor-success, var(--color-success-fg, #1a7f37))'
			),
		onError: (message) => {
			button.title = message;
			setIcon(
				ICON_X,
				'var(--fgColor-danger, var(--color-danger-fg, #cf222e))'
			);
		},
		onReset: () => {
			button.title = 'Copy README to clipboard';
			setIcon(ICON_COPY);
		}
	});

	return button;
}

function injectInlineButton(repo: RepoRef) {
	const anchor = findReadmeToolbarAnchor();
	if (!anchor || !anchor.parentElement) {
		if (findReadmeSection()) logMissingAnchorOnce();
		return;
	}

	const existing = document.getElementById(INLINE_BUTTON_ID);
	if (
		existing?.dataset.repo === `${repo.owner}/${repo.repo}` &&
		existing.nextElementSibling === anchor
	) {
		return;
	}
	existing?.remove();

	const button = buildInlineButton(repo);
	anchor.parentElement.insertBefore(button, anchor);
}

/* -------------------------------------------------------------------------- */
/*  Orchestration                                                              */
/* -------------------------------------------------------------------------- */

function tryInject() {
	const repo = parseRepoFromUrl(new URL(window.location.href));
	if (!repo) {
		document.getElementById(TOP_BUTTON_ID)?.remove();
		document.getElementById(INLINE_BUTTON_ID)?.remove();
		return;
	}

	const topContainer = findActionsContainer();
	if (topContainer) injectTopButton(topContainer, repo);

	injectInlineButton(repo);
}

export default defineContentScript({
	matches: ['https://github.com/*'],
	runAt: 'document_idle',
	main() {
		tryInject();

		const observer = new MutationObserver(() => tryInject());
		observer.observe(document.body, { childList: true, subtree: true });

		document.addEventListener('turbo:load', tryInject);
		document.addEventListener('turbo:render', tryInject);
		document.addEventListener('pjax:end', tryInject);
	}
});
