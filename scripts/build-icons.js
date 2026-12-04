/* Render the two icons not in the designer's set (docs/brand): the maskable one, padded into
 * the circle Android crops to, and a 64px one. The other icons in static/ are their files as is. */

import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const icons = [
	{ source: 'static/maskable.svg', dest: 'static/maskable-icon-512x512.png', size: 512 },
	{ source: 'static/icon.svg', dest: 'static/pwa-64x64.png', size: 64 }
];

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
try {
	for (const { source, dest, size } of icons) {
		const page = await browser.newPage({ viewport: { width: size, height: size } });
		const svg = await readFile(root(source), 'utf8');
		await page.setContent(`<!doctype html><style>* { margin: 0 } svg { display: block; width: ${size}px; height: ${size}px }</style>${svg}`);
		await page.screenshot({ path: root(dest), omitBackground: true });
		await page.close();
		console.log(`[icons] wrote ${dest}`);
	}
} finally {
	await browser.close();
}
