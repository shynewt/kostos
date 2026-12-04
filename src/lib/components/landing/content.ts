/* Landing copy. The FAQ feeds both the page and its FAQPage structured data, which search engines
 * expect to match the visible text word for word. */

import type { LandingIconName } from './LandingIcon.svelte';

export type Fact = { title: string; detail: string; icon: LandingIconName };
/** `body` shows text between backticks as code */
export type Showcase = { icon: LandingIconName; title: string; body: string; image: string; width: number; height: number; alt: string };
export type Faq = { question: string; answer: string };

export const FACTS: Fact[] = [
	{ title: 'Free', detail: 'Open source, no ads', icon: 'gift' },
	{ title: 'No sign-up', detail: 'Share a link, that’s it', icon: 'link' },
	{ title: 'Private', detail: 'Only your group can read it', icon: 'lock' },
	{ title: 'Offline', detail: 'Syncs when you’re back', icon: 'offline' }
];

/** Screens from the demo group; `npm run landing-screenshots` retakes them at these sizes. They're shown in
 * pairs, the last one beside the demo card, so neighbours are kept to similar heights. */
export const SHOWCASE: Showcase[] = [
	{
		icon: 'settle',
		title: 'See who owes whom',
		body: 'Kostos works out the fewest transfers to make everyone even.',
		image: '/landing/settle.webp', width: 780, height: 1228,
		alt: 'You’re owed €222.92, and three transfers settle the group: Bob pays you €222.92, Bob pays Dan €67.12, Carol pays Dan €66.24'
	},
	{
		icon: 'chart',
		title: 'See where it went',
		body: 'Spending by week or month, by category, person or trip.',
		image: '/landing/stats.webp', width: 780, height: 1400,
		alt: 'Group stats: €1,729.45 spent in total, a weekly spending chart and a breakdown by category'
	},
	{
		icon: 'split',
		title: 'Split it any way',
		body: 'Evenly, by shares or by exact amounts. Two people paid? Record what each put in.',
		image: '/landing/split.webp', width: 780, height: 660,
		alt: 'Splitting €84 by shares: Alice 2, Bob 1, Carol 3 and Dan 1, so €24, €12, €36 and €12'
	},
	{
		icon: 'globe',
		title: 'Pay in any currency',
		body: '153 currencies at the day’s rate, or the exact amount your bank charged.',
		image: '/landing/currency.webp', width: 780, height: 660,
		alt: 'A $45 expense charged as €42.10, 1.7% above the market rate of 1 USD = 0.92 EUR'
	},
	{
		icon: 'calculator',
		title: 'Type the maths',
		body: 'Write a sum like `(120+48)/2` straight into the amount. Kostos guesses the category from the name.',
		image: '/landing/category.webp', width: 780, height: 940,
		alt: 'A new expense typed as (120+48)/2, worked out to €84, called Seafood dinner, with Restaurants guessed as the category'
	},
	{
		icon: 'user',
		title: 'Always know your share',
		body: 'Every expense shows who paid, what you owe and how it moves your balance.',
		image: '/landing/expense.webp', width: 780, height: 940,
		alt: 'A €42 lunch split evenly between you and Bob, €21 each, raising your balance by €21'
	},
	{
		icon: 'link',
		title: 'Join with a link',
		body: 'Friends open the link and pick their name. No account, no app store.',
		image: '/landing/join.webp', width: 780, height: 1036,
		alt: 'The invite screen for Weekend in Lisbon: pick your name from Alice, Bob and Charlie'
	}
];

export const MORE_FEATURES: { label: string; icon: LandingIconName }[] = [
	{ label: 'Trips with their own dates', icon: 'suitcase' },
	{ label: 'Repeating expenses', icon: 'repeat' },
	{ label: 'Income, not just costs', icon: 'income' },
	{ label: 'Invite by QR code', icon: 'qr' },
	{ label: 'Several groups on one phone', icon: 'layers' },
	{ label: 'Export to CSV', icon: 'export' },
	{ label: 'Back up and restore', icon: 'backup' },
	{ label: 'Light and dark themes', icon: 'theme' },
	{ label: 'Installs from the browser', icon: 'phone' },
	{ label: 'Host it yourself', icon: 'server' }
];

export const FAQS: Faq[] = [
	{ question: 'Is Kostos really free?', answer: 'Yes. Kostos is free and open source, with no paid tier and no ads.' },
	{
		question: 'Do I need an account?',
		answer: 'No. Each group has a random key inside its invite link. Anyone you send the link to can join; there is no email, password or sign-up.'
	},
	{
		question: 'How is my data protected?',
		answer: 'Every change is encrypted on your device before it reaches the sync server. The server stores data it can’t read, and the group key never leaves the devices in the group.'
	},
	{
		question: 'Does Kostos work offline?',
		answer: 'Yes. Expenses you add offline are saved on your device straight away and sync the next time you’re online.'
	},
	{
		question: 'How do I install it on my phone?',
		answer: 'On Android, accept your browser’s offer to install Kostos, or choose Install app from its menu. On iPhone, open kostos.app in Safari, tap Share, then Add to Home Screen.'
	},
	{
		question: 'Can several people use the same group?',
		answer: 'Yes. Everyone with the invite link can join from their own phone, and from more than one device. Changes sync live.'
	}
];

export type Verdict = 'yes' | 'no' | 'partial' | 'unknown';
export type Cell = { verdict: Verdict; note?: string };
export type ComparisonRow = { feature: string; cells: Cell[] };

export const COMPARED_APPS = ['Kostos', 'Splitwise', 'Tricount', 'Settle Up', 'Spliit'];
/** When the competitor facts below were last checked against each app's own pages. */
export const COMPARED_ON = '23 November 2026';

const yes: Cell = { verdict: 'yes' };
const no: Cell = { verdict: 'no' };
const unknown: Cell = { verdict: 'unknown' };

export const COMPARISON: ComparisonRow[] = [
	{ feature: 'End-to-end encrypted', cells: [yes, no, no, no, no] },
	{ feature: 'No account needed', cells: [yes, no, { verdict: 'partial', note: 'Optional' }, unknown, yes] },
	{ feature: 'Everything free', cells: [yes, { verdict: 'no', note: 'Daily limit' }, yes, { verdict: 'no', note: 'Paid extras' }, yes] },
	{ feature: 'No ads', cells: [yes, no, yes, no, yes] },
	{ feature: 'Currency conversion', cells: [yes, { verdict: 'partial', note: 'Pro only' }, yes, yes, yes] },
	{ feature: 'Works offline', cells: [yes, yes, yes, yes, unknown] },
	{ feature: 'No app store needed', cells: [yes, yes, unknown, yes, yes] },
	{ feature: 'Open source', cells: [yes, no, no, no, yes] },
	{ feature: 'Host it yourself', cells: [yes, no, no, no, yes] }
];

export const COMPARISON_SOURCES: { label: string; href: string }[] = [
	{ label: 'Splitwise', href: 'https://www.splitwise.com/pro' },
	{ label: 'Tricount', href: 'https://help.tricount.com/articles/tricount-faqs' },
	{ label: 'Settle Up', href: 'https://apps.apple.com/us/app/settle-up-group-expenses/id737534985' },
	{ label: 'Spliit', href: 'https://github.com/spliit-app/spliit' }
];
