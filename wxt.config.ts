import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
	manifest: {
		name: 'GitHub Copy README',
		description:
			"Adds a 'Copy README' button to GitHub repo pages that copies the repository's README to the clipboard.",
		permissions: ['clipboardWrite'],
		host_permissions: ['https://api.github.com/*']
	}
});
