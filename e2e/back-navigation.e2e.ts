/* The phone's back button after finishing a screen: it should return to where the user came
 * from, not to a second copy of the page or to a form that's already done. Needs `npm run build`
 * first. Set PLAYWRIGHT_CHROMIUM_PATH to use a Chromium other than the one Playwright downloaded. */

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const PORT = 18_746;
const BASE = `http://127.0.0.1:${PORT}`;

let server: ChildProcess;
let browser: Browser;
let page: Page;

beforeAll(async () => {
	if (!existsSync(fileURLToPath(new URL('../build/200.html', import.meta.url)))) {
		throw new Error('no production build; run `npm run build` before `npm run test:e2e`');
	}
	server = spawn(process.execPath, [fileURLToPath(new URL('../scripts/serve.js', import.meta.url))], {
		env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
		stdio: ['ignore', 'pipe', 'pipe']
	});
	await new Promise<void>((resolve, reject) => {
		server.stdout!.on('data', (chunk: Buffer) => {
			if (/listening/i.test(chunk.toString())) resolve();
		});
		server.once('exit', (code) => reject(new Error(`serve.js exited with ${code}`)));
	});
	browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
});

afterAll(async () => {
	await browser?.close();
	server?.kill();
});

beforeEach(async () => {
	const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
	page = await context.newPage();
	await page.goto(`${BASE}/`);
	await page.getByRole('button', { name: /live demo/ }).click();
	await page.waitForURL(/\/p\/DEMO$/);
});

afterEach(async () => {
	await page.context().close();
});

const path = () => new URL(page.url()).pathname;

async function openFirstExpense(): Promise<string> {
	await page.goto(`${BASE}/p/DEMO/expenses`);
	await page.locator('.expense-row').first().click();
	await page.waitForURL(/\/expenses\/[^/]+$/);
	return path();
}

async function openEditForm(): Promise<void> {
	await page.getByRole('button', { name: 'Edit' }).first().click();
	await page.waitForURL(/\/edit$/);
	await page.getByLabel('Amount, accepts math expressions').waitFor();
}

describe('back after finishing a screen', () => {
	it('leaves an edited expense in one step', async () => {
		const detail = await openFirstExpense();
		await openEditForm();
		await page.click('.save-btn');
		await expect.poll(path).toBe(detail);

		await page.goBack();
		await expect.poll(path).toBe('/p/DEMO/expenses');
	});

	it('leaves an expense in one step after cancelling its edit', async () => {
		const detail = await openFirstExpense();
		await openEditForm();
		await page.getByRole('button', { name: 'Cancel' }).click();
		await expect.poll(path).toBe(detail);

		await page.goBack();
		await expect.poll(path).toBe('/p/DEMO/expenses');
	});

	it('returns to the list after a delete, and back never reaches the deleted expense', async () => {
		await openFirstExpense();
		await page.getByRole('button', { name: 'Delete' }).click();
		await expect.poll(path).toBe('/p/DEMO/expenses');

		await page.goBack();
		await expect.poll(path).toBe('/p/DEMO');
	});

	it('stays in the app when an expense opened in a new tab is edited, then deleted', async () => {
		const detail = await openFirstExpense();
		page = await page.context().newPage();
		await page.goto(`${BASE}${detail}`);
		await openEditForm();
		await page.click('.save-btn');
		await expect.poll(path).toBe(detail);

		await page.getByRole('button', { name: 'Delete' }).click();
		await expect.poll(path).toBe('/p/DEMO/expenses');
	});

	it('goes back past the new group form once the group exists', async () => {
		await page.goto(`${BASE}/`);
		await page.getByRole('link', { name: 'Create a group' }).first().click();
		await page.waitForURL(`${BASE}/new`);
		await page.fill('input[placeholder="Group name"]', 'Weekend');
		await page.fill('input[placeholder="Your name"]', 'Alice');
		await page.getByRole('button', { name: 'Create group', exact: true }).click();
		await page.waitForURL(/\/p\/[0-9a-f]{32}$/);

		await page.goBack();
		await expect.poll(path).toBe('/');
	});

	it('goes back past the new group form after cancelling it', async () => {
		await page.goto(`${BASE}/`);
		await page.getByRole('link', { name: 'Create a group' }).first().click();
		await page.waitForURL(`${BASE}/new`);
		await page.getByRole('button', { name: 'Cancel' }).click();
		await expect.poll(path).toBe('/');

		await page.goBack();
		await expect.poll(path).toBe('/p/DEMO');
	});
});
