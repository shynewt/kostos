/* Guesses a category from built-in word lists, for descriptions the group's own history can't
 * place yet: a new group, or a word nobody in it has used before. Every file in words/ is
 * loaded, so adding a language needs no change here. */

import { tokenize } from '$lib/category-guess';
import type { Category } from '$lib/types';
import { MEANING_NAMES, MEANINGS, type Meaning, type WordList } from './meanings';

export const WORD_LISTS: Record<string, WordList> = Object.fromEntries(
	Object.entries(import.meta.glob<WordList>('./words/*.ts', { eager: true, import: 'default' })).map(
		([path, list]) => [path.replace(/^.*\/|\.ts$/g, ''), list]
	)
);

/** Lowercase, without accents, so "Café" and "cafe" are the same word. */
export function normalizeWord(text: string): string {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replace(/œ/g, 'oe')
		.replace(/æ/g, 'ae')
		.replace(/ß/g, 'ss');
}

const IGNORED = new Set(Object.values(WORD_LISTS).flatMap((list) => (list.ignore ?? []).map(normalizeWord)));

const MEANINGS_BY_WORD = new Map<string, Set<Meaning>>();
for (const list of Object.values(WORD_LISTS)) {
	for (const [meaning, words] of Object.entries(list.words) as [Meaning, string[]][]) {
		for (const word of words) {
			const key = normalizeWord(word);
			const meanings = MEANINGS_BY_WORD.get(key) ?? new Set();
			meanings.add(meaning);
			MEANINGS_BY_WORD.set(key, meanings);
		}
	}
}

const MEANINGS_BY_EMOJI = new Map<string, Meaning>();
for (const meaning of MEANING_NAMES) {
	for (const emoji of MEANINGS[meaning].emoji) MEANINGS_BY_EMOJI.set(withoutEmojiStyle(emoji), meaning);
}

// the emoji picker and the lists above don't agree on the invisible "show as emoji" mark
function withoutEmojiStyle(emoji: string): string {
	return emoji.replace(/️/g, '');
}

function words(text: string): string[] {
	return tokenize(normalizeWord(text)).filter((word) => !IGNORED.has(word));
}

/** The word and its likely singulars: lists hold "egg", descriptions say "eggs" or "huevos". */
function forms(word: string): string[] {
	const out = [word];
	if (word.endsWith('ies')) out.push(`${word.slice(0, -3)}y`);
	if (word.endsWith('es')) out.push(word.slice(0, -2));
	if (word.endsWith('s')) out.push(word.slice(0, -1));
	return out;
}

/** The word's meaning, or undefined for an unknown word and for one the languages disagree on
 *  ("gas": fuel in English, the gas bill in Spanish). */
function meaningOfWord(word: string): Meaning | undefined {
	for (const form of forms(word)) {
		const meanings = MEANINGS_BY_WORD.get(form);
		if (meanings) return meanings.size === 1 ? [...meanings][0] : undefined;
	}
	return undefined;
}

/** What a group's category stands for: its name and emoji say it best, since groups rename and
 *  re-emoji the starting set; a starting category nothing else explains keeps its original meaning. */
function meaningsOfCategory(category: Category): Set<Meaning> {
	const meanings = new Set<Meaning>();
	for (const word of words(category.name)) {
		const meaning = meaningOfWord(word);
		if (meaning) meanings.add(meaning);
	}
	const byEmoji = MEANINGS_BY_EMOJI.get(withoutEmojiStyle(category.emoji));
	if (byEmoji) meanings.add(byEmoji);
	if (meanings.size === 0) {
		for (const meaning of MEANING_NAMES) {
			if (MEANINGS[meaning].defaultCategoryId === category.id) meanings.add(meaning);
		}
	}
	return meanings;
}

/** Best-guess category id for a description, or null when no word points anywhere or the
 *  words point two ways. Each word votes once: for the categories it names (so a group's "Dog"
 *  category catches "dog food" without any list knowing about dogs), or else for the categories
 *  that stand for its meaning. A meaning the group has no category for counts against guessing,
 *  so "doctor's visit" doesn't land in Activities just because "visit" does. */
export function guessCategoryFromWords(text: string, categories: Category[]): string | null {
	const named = categories.map((category) => ({ id: category.id, forms: new Set(words(category.name).flatMap(forms)) }));
	const covered = categories.map((category) => ({ id: category.id, meanings: meaningsOfCategory(category) }));

	const scores = new Map<string, number>();
	let unplaced = 0;
	const vote = (ids: string[]) => {
		for (const id of ids) scores.set(id, (scores.get(id) ?? 0) + 1);
	};
	for (const word of words(text)) {
		const naming = named.filter((category) => forms(word).some((form) => category.forms.has(form)));
		if (naming.length > 0) {
			vote(naming.map((category) => category.id));
			continue;
		}
		const meaning = meaningOfWord(word);
		if (!meaning) continue;
		let targets = covered.filter((category) => category.meanings.has(meaning));
		const fallback = MEANINGS[meaning].fallback;
		if (targets.length === 0 && fallback) targets = covered.filter((category) => category.meanings.has(fallback));
		if (targets.length === 0) unplaced++;
		vote(targets.map((category) => category.id));
	}

	const ranked = [...scores].sort((a, b) => b[1] - a[1]);
	if (ranked.length === 0 || ranked[0][1] <= unplaced || ranked[1]?.[1] === ranked[0][1]) return null;
	return ranked[0][0];
}
