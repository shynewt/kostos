/* Expense form scenarios in a real browser against the production build, so the Svelte
 * wiring is covered and not just the pure money logic. Needs `npm run build` first. Set
 * PLAYWRIGHT_CHROMIUM_PATH to use a Chromium other than the one Playwright downloaded. */

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page, type Route } from 'playwright';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const PORT = 18_741;
const BASE = `http://127.0.0.1:${PORT}`;
const FX_API = '**/open.er-api.com/**';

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

async function openDemo(context: BrowserContext): Promise<void> {
	page = await context.newPage();
	await page.goto(`${BASE}/`);
	await page.getByRole('button', { name: /live demo/ }).click();
	await page.waitForURL(/\/p\/DEMO$/);
}

// fresh context per test: no rate cache or demo data carried over
beforeEach(async () => {
	await openDemo(await browser.newContext());
});

afterEach(async () => {
	await page.context().close();
});

function fxResponse(rate: number) {
	return { status: 200, contentType: 'application/json', body: JSON.stringify({ result: 'success', rates: { EUR: rate } }) };
}

async function openAddForm(): Promise<void> {
	await page.goto(`${BASE}/p/DEMO/add`);
	await page.waitForSelector('[aria-label="Amount, accepts math expressions"]');
	// the form slides up as a sheet; positions are only stable once it lands
	await page.locator('.page-sheet').evaluate((sheet) => Promise.all(sheet.getAnimations().map((a) => a.finished)));
}

async function pickCurrency(code: string): Promise<void> {
	await page.click('.currency-chip');
	await page.fill('[aria-label="Search currencies"]', code);
	await page.locator('.currency-row', { hasText: code }).first().click();
}

const amountInput = () => page.locator('[aria-label="Amount, accepts math expressions"]');
const chargedInput = () => page.locator('[aria-label="Amount charged in EUR"]');
const delta = () => page.locator('.fx-delta');

async function saveAndOpen(title: string): Promise<string> {
	await page.getByLabel('What for?', { exact: true }).fill(title);
	await page.click('.save-btn');
	await page.waitForURL(/\/p\/DEMO$/);
	await page.goto(`${BASE}/p/DEMO/expenses`);
	await page.getByText(title).first().click();
	await page.waitForURL(/\/expenses\/[^/]+$/);
	return page.url();
}

describe('exchange rate', () => {
	it('keeps a charged amount typed while the market rate is still loading', async () => {
		let release!: () => void;
		const held = new Promise<void>((resolve) => (release = resolve));
		let fetchStarted!: () => void;
		const started = new Promise<void>((resolve) => (fetchStarted = resolve));
		await page.route(FX_API, async (route: Route) => {
			fetchStarted();
			await held;
			await route.fulfill(fxResponse(0.92));
		});

		await openAddForm();
		await amountInput().fill('10');
		await pickCurrency('USD');
		await started;
		await chargedInput().fill('8.00');
		release();
		await expect.poll(() => page.locator('.fx-status').innerText()).toContain('Market 1 USD = 0.92 EUR');

		expect(await chargedInput().inputValue()).toBe('8.00');
		expect(await delta().innerText()).toBe('−13.0%');
	});

	it('defaults to the market value and follows the amount until a charge is typed', async () => {
		await page.route(FX_API, (route) => route.fulfill(fxResponse(0.9)));
		await openAddForm();
		await amountInput().fill('10');
		await pickCurrency('USD');
		await expect.poll(() => chargedInput().inputValue()).toBe('9.00');
		expect(await delta().innerText()).toBe('market');

		await amountInput().fill('20');
		await expect.poll(() => chargedInput().inputValue()).toBe('18.00');

		await chargedInput().fill('18.90');
		await amountInput().fill('30');
		expect(await chargedInput().inputValue()).toBe('18.90');

		await page.getByText('Use market rate').click();
		await expect.poll(() => chargedInput().inputValue()).toBe('27.00');
	});

	it('keeps what the bank charged through save, reopen and an amount edit, and reports the fee', async () => {
		await page.route(FX_API, (route) => route.fulfill(fxResponse(0.9213)));
		await openAddForm();
		await amountInput().fill('100');
		await pickCurrency('USD');
		await expect.poll(() => chargedInput().inputValue()).toBe('92.13');
		await chargedInput().fill('94.20');
		expect(await delta().innerText()).toBe('+2.2%');
		const detailUrl = await saveAndOpen('E2E card dinner');

		await expect.poll(() => page.locator('.hero-fee').innerText()).toContain('(2.2%) above the market rate of 0.9213');

		await page.goto(`${detailUrl}/edit`);
		expect(await chargedInput().inputValue()).toBe('94.20');
		await amountInput().fill('120');
		expect(await chargedInput().inputValue()).toBe('94.20');
		await page.click('.save-btn');
		await page.waitForURL(detailUrl);
		await expect.poll(() => page.locator('.hero-fx').innerText()).toContain('= €94.20');

		await page.goto(`${BASE}/p/DEMO/stats`);
		// pinned at €94.20 while $120 is worth €110.56 at market: the card beat the market
		await expect.poll(() => page.locator('.fee-tile').innerText()).toMatch(/exchange fees/i);
		expect(await page.locator('.fee-value').innerText()).toBe('−€16.36');
		expect(await page.locator('.fee-tile .stat-sub').innerText()).toContain('14.8% below the market rate on 1');
	});

	it('shows what a rounded charged amount is saved as', async () => {
		await page.route(FX_API, (route) => route.fulfill(fxResponse(0.9)));
		await openAddForm();
		await amountInput().fill('1');
		await pickCurrency('USD');
		await chargedInput().fill('1.234');
		await expect.poll(() => page.locator('.fx-status').innerText()).toContain('Saved as 1.23 EUR.');
	});
});

describe('rounding notes', () => {
	beforeEach(async () => {
		await page.route(FX_API, (route) => route.abort());
		await openAddForm();
		await amountInput().fill('2.47');
		await pickCurrency('KWD');
		await chargedInput().fill('7.41');
	});

	it('flags exact-split rows that round in opposite directions', async () => {
		await page.locator('.split-tab', { hasText: 'Amounts' }).click();
		const rows = page.locator('input[aria-label^="Amount for"]');
		await rows.nth(0).fill('1.234');
		await rows.nth(1).fill('1.236');
		const notes = await page.locator('.rounding-note').allInnerTexts();
		expect(notes).toEqual(expect.arrayContaining(['Saved as 1.23', 'Saved as 1.24']));
	});

	it('flags paid-by rows that round', async () => {
		await page.getByRole('button', { name: 'Add another payer' }).click();
		await page.getByRole('dialog', { name: 'Who else paid?' }).getByRole('button', { name: 'Bob' }).click();
		const rows = page.locator('input[aria-label^="Amount paid by"]');
		await rows.nth(0).fill('1.234');
		await rows.nth(1).fill('1.236');
		const notes = await page.locator('.rounding-note').allInnerTexts();
		expect(notes).toEqual(expect.arrayContaining(['Saved as 1.23', 'Saved as 1.24']));
	});
});

describe('several payers', () => {
	async function addPayer(name: string): Promise<void> {
		await page.getByRole('button', { name: 'Add another payer' }).click();
		const sheet = page.getByRole('dialog', { name: 'Who else paid?' });
		await sheet.getByRole('button', { name: name }).click();
	}

	it('adds payers from the sheet, tracks what is left and saves each amount', async () => {
		await openAddForm();
		await amountInput().fill('30');
		await page.getByRole('button', { name: 'Add another payer' }).click();
		const sheet = page.getByRole('dialog', { name: 'Who else paid?' });
		expect(await sheet.getByRole('button', { name: /Alice/ }).count()).toBe(0);
		await sheet.getByRole('button', { name: 'Bob' }).click();
		const rows = page.locator('input[aria-label^="Amount paid by"]');
		expect(await rows.count()).toBe(2);
		const status = page.locator('.paid-status');
		expect(await status.innerText()).toContain('€30.00 left');
		await rows.nth(0).fill('20');
		await rows.nth(1).fill('15');
		expect(await status.innerText()).toContain('€5.00 too much');
		await rows.nth(1).fill('10');
		expect(await status.innerText()).toContain('All paid');
		await saveAndOpen('E2E two payers');
		await page.getByText('€20.00').first().waitFor();
		expect(await page.getByText('€10.00').count()).toBeGreaterThan(0);
	});

	it('goes back to a single payer when the others are removed', async () => {
		await openAddForm();
		await amountInput().fill('30');
		await addPayer('Bob');
		await page.getByRole('button', { name: 'Remove Bob as a payer' }).click();
		expect(await page.locator('input[aria-label^="Amount paid by"]').count()).toBe(0);
		expect(await page.getByRole('button', { name: 'Add another payer' }).count()).toBe(1);
	});
});

describe('validation message timing', () => {
	it('waits for the latest edit before showing a problem, while Save disables at once', async () => {
		await openAddForm();
		await page.getByLabel('What for?', { exact: true }).fill('E2E timing');
		await amountInput().fill('1+');
		expect(await page.locator('.save-btn').isDisabled()).toBe(true);
		await page.waitForTimeout(550);
		await amountInput().fill('1+(');
		await page.waitForTimeout(350);
		expect(await page.locator('.save-problem').count()).toBe(0);
		await page.waitForTimeout(700);
		expect(await page.locator('.save-problem').innerText()).toContain("isn't a valid number");
	});
});

describe('income', () => {
	async function saveIncome(title: string): Promise<void> {
		await openAddForm();
		await page.getByRole('radio', { name: 'income' }).click();
		await amountInput().fill('100');
		await saveAndOpen(title);
	}

	async function openEditForm(): Promise<void> {
		await page.getByRole('button', { name: 'Edit' }).first().click();
		await amountInput().waitFor();
	}

	it('saves money coming in as received by one person and owed to the rest', async () => {
		await openAddForm();
		await page.getByRole('radio', { name: 'income' }).click();
		await amountInput().fill('100');
		expect(await page.getByRole('button', { name: /Received by/ }).count()).toBe(1);
		expect(await page.locator('.save-btn').innerText()).toBe('Save income');
		await saveAndOpen('E2E deposit back');
		expect(await page.locator('.hero-amount').innerText()).toBe('+€100.00');
		expect(await page.locator('.hero-stickers').innerText()).toContain('INCOME');
		expect(await page.locator('.paid-tag').innerText()).toBe('RECEIVED');
		expect(await page.locator('.share-amount').innerText()).toBe('€25.00');
		expect(await page.locator('.share-impact').innerText()).toBe('−€75.00');
	});

	it('reopens for editing as an income with a positive amount', async () => {
		await saveIncome('E2E refund to edit');
		await openEditForm();
		expect(await page.getByRole('radio', { name: 'income' }).getAttribute('aria-checked')).toBe('true');
		expect(await amountInput().inputValue()).toBe('100.00');
	});

	it('turns back into an expense when the type is switched', async () => {
		await saveIncome('E2E refund to flip');
		await openEditForm();
		await page.getByRole('radio', { name: 'expense' }).click();
		await page.click('.save-btn');
		await page.locator('.share-impact', { hasText: '+€75.00' }).waitFor();
		expect(await page.locator('.hero-amount').innerText()).toBe('€100.00');
	});
});

describe('choosing who shares', () => {
	const checkedCount = () => page.locator('.member-row .checkbox.on').count();

	it('clears everyone and brings them back from the split header', async () => {
		await openAddForm();
		expect(await checkedCount()).toBe(4);
		const everyone = page.getByRole('checkbox', { name: /^Everyone/ });
		expect(await everyone.getAttribute('aria-checked')).toBe('true');
		await everyone.click();
		expect(await checkedCount()).toBe(0);
		expect(await everyone.getAttribute('aria-checked')).toBe('false');
		await page.getByRole('checkbox', { name: 'Include Bob' }).click();
		expect(await everyone.getAttribute('aria-checked')).toBe('mixed');
		await everyone.click();
		expect(await checkedCount()).toBe(4);
	});

	it('keeps only the person whose row is held down', async () => {
		await openAddForm();
		const row = page.locator('.member-row', { hasText: 'Bob' });
		const box = (await row.locator('.checkbox').boundingBox())!;
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		await page.waitForTimeout(650);
		await page.mouse.up();
		expect(await checkedCount()).toBe(1);
		expect(await row.locator('.checkbox').getAttribute('aria-checked')).toBe('true');
	});
});

describe('leaving the add form', () => {
	const discardSheet = () => page.getByRole('dialog', { name: 'Discard this expense?' });

	it('closes an empty form straight away', async () => {
		await openAddForm();
		await page.getByRole('button', { name: 'Cancel' }).click();
		await page.waitForURL(/\/p\/DEMO$/);
		expect(await discardSheet().count()).toBe(0);
	});

	it('asks before throwing away what was typed', async () => {
		await openAddForm();
		await page.getByLabel('Amount, accepts math expressions').fill('12');
		await page.getByRole('button', { name: 'Cancel' }).click();
		await discardSheet().getByRole('button', { name: 'Keep editing' }).click();
		await expect.poll(() => discardSheet().count()).toBe(0);
		expect(await page.getByLabel('Amount, accepts math expressions').inputValue()).toBe('12');

		await page.getByRole('button', { name: 'Cancel' }).click();
		await discardSheet().getByRole('button', { name: 'Discard' }).click();
		await page.waitForURL(/\/p\/DEMO$/);
	});

	it('opens over the current screen from the + button, and back asks before discarding', async () => {
		await page.goto(`${BASE}/p/DEMO/expenses`);
		await page.locator('.expense-row').first().waitFor();
		await page.getByRole('link', { name: 'Add expense' }).click();
		await page.waitForURL(/\/p\/DEMO\/add$/);
		expect(await page.locator('[data-page="expenses-list"]').count()).toBe(1);

		await page.getByLabel('Amount, accepts math expressions').fill('7');
		await page.goBack();
		await discardSheet().getByRole('button', { name: 'Discard' }).click();
		await page.waitForURL(/\/p\/DEMO\/expenses$/);
		await expect.poll(() => page.locator('.page-sheet').count()).toBe(0);
	});
});

describe('category and note', () => {
	const categoryChip = () => page.getByRole('button', { name: /^(Category: |Choose a category)/ });

	it('guesses a category from a common word, shown in the details row', async () => {
		await openAddForm();
		await page.getByLabel('What for?', { exact: true }).fill('Kino');
		await expect.poll(() => categoryChip().getAttribute('aria-label')).toBe('Category: Activities, guessed from the description');
		expect(await categoryChip().innerText()).toContain('Activities');

		await categoryChip().click();
		await page.getByRole('dialog', { name: 'Category' }).getByRole('button', { name: /Activities/ }).click();
		await expect.poll(() => categoryChip().getAttribute('aria-label')).toBe('Category: Activities');
	});

	it('leaves the category empty when guessing from common words is off', async () => {
		await page.goto(`${BASE}/p/DEMO/settings/categories`);
		await page.getByRole('switch', { name: 'From common words' }).click();
		await expect.poll(() => page.getByRole('switch', { name: 'From common words' }).getAttribute('aria-checked')).toBe('false');

		await page.getByRole('link', { name: 'Add expense' }).click();
		await amountInput().waitFor();
		await page.getByLabel('What for?', { exact: true }).fill('Kino');
		await page.waitForTimeout(600);
		expect(await categoryChip().getAttribute('aria-label')).toBe('Choose a category');
	});

	it('adds a note from the button beside the description', async () => {
		await openAddForm();
		await page.getByRole('button', { name: 'Add a note' }).click();
		await page.getByRole('dialog', { name: 'Note' }).getByRole('textbox').fill('Paid at the door');
		await page.getByRole('button', { name: 'Done' }).click();
		await expect.poll(() => page.getByRole('button', { name: 'Note: Paid at the door' }).count()).toBe(1);
	});
});

describe('date', () => {
	const dateChip = () => page.getByRole('button', { name: /^Date: / });
	const dateSheet = () => page.getByRole('dialog', { name: 'Date' });

	// headless Chromium draws no picker, so showPicker is swapped for one that records the call or refuses
	async function openAddFormOnPhone(picker: 'opens' | 'refuses'): Promise<void> {
		await page.context().close();
		const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
		await context.addInitScript((refuses) => {
			HTMLInputElement.prototype.showPicker = function () {
				if (refuses) throw new DOMException('refused', 'NotAllowedError');
				document.documentElement.dataset.pickerOpenedFor = this.type;
			};
		}, picker === 'refuses');
		await openDemo(context);
		await openAddForm();
	}

	it('keeps the Date drawer on desktop', async () => {
		await openAddForm();
		await dateChip().click();
		await dateSheet().waitFor();
		expect(await page.locator('.native-date').count()).toBe(0);
	});

	it('opens the phone’s own date picker straight from the chip', async () => {
		await openAddFormOnPhone('opens');
		await dateChip().tap();
		expect(await page.evaluate(() => document.documentElement.dataset.pickerOpenedFor)).toBe('date');
		expect(await dateSheet().count()).toBe(0);

		const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
		await page.locator('.native-date').fill(yesterday);
		await expect.poll(() => dateChip().getAttribute('aria-label')).toBe('Date: Yesterday');
	});

	it('falls back to the Date drawer when the phone refuses to show its picker', async () => {
		await openAddFormOnPhone('refuses');
		await dateChip().tap();
		await dateSheet().waitFor();
	});
});

describe('shares', () => {
	const shareField = (name: string) => page.getByLabel(`Shares for ${name}`, { exact: true });
	const percents = () => page.locator('.share-percent').allInnerTexts();

	it('takes typed shares and shows each person’s percentage', async () => {
		await openAddForm();
		await amountInput().fill('100');
		await page.getByRole('button', { name: /Shares/ }).click();
		await expect.poll(percents).toEqual(['25%', '25%', '25%', '25%']);

		await shareField('Alice').fill('99');
		await page.getByRole('checkbox', { name: 'Remove Carol' }).click();
		await page.getByRole('checkbox', { name: 'Remove Dan' }).click();
		await expect.poll(percents).toEqual(['99%', '1%']);
		expect(await page.locator('.member-sub .num').allInnerTexts()).toEqual(['€99.00', '€1.00']);

		await page.getByRole('button', { name: 'Increase shares' }).first().click();
		expect(await shareField('Alice').inputValue()).toBe('100');
	});

	it('keeps an emptied field, unticks a person given 0 and ignores anything but digits', async () => {
		await openAddForm();
		await amountInput().fill('30');
		await page.getByRole('button', { name: /Shares/ }).click();
		expect(await page.getByRole('button', { name: 'Decrease shares' }).first().isDisabled()).toBe(true);
		expect(await page.locator('.sanity').innerText()).toContain('€7.50');

		await shareField('Bob').fill('');
		await shareField('Bob').blur();
		expect(await shareField('Bob').inputValue()).toBe('1');

		await shareField('Bob').fill('0');
		await shareField('Bob').blur();
		expect(await page.getByRole('checkbox', { name: 'Include Bob' }).count()).toBe(1);
		await expect.poll(percents).toEqual(['33%', '33%', '33%']);
		expect(await page.locator('.sanity').innerText()).toContain('€10.00');

		await page.getByRole('checkbox', { name: 'Include Bob' }).click();
		expect(await shareField('Bob').inputValue()).toBe('1');

		await shareField('Carol').fill('1.5');
		await shareField('Carol').blur();
		expect(await shareField('Carol').inputValue()).toBe('1');
	});
});
