import { describe, expect, it } from 'vitest';
import { tokenize } from '$lib/category-guess';
import { normalizeWord, WORD_LISTS } from './guess';
import { MEANING_NAMES, MEANINGS } from './meanings';

// these run against every file in words/, so a new language gets the same checks
describe.each(Object.entries(WORD_LISTS))('the %s word list', (_name, list) => {
	const entries = Object.entries(list.words).flatMap(([meaning, words]) => words.map((word) => ({ meaning, word })));

	it('has words', () => {
		expect(entries.length).toBeGreaterThan(0);
	});

	it('holds single words, since descriptions are matched word by word', () => {
		const phrases = entries.filter(({ word }) => tokenize(normalizeWord(word)).join(' ') !== normalizeWord(word));
		expect(phrases.map(({ word }) => word)).toEqual([]);
	});

	it('files each word under one meaning only', () => {
		const seen = new Map<string, string>();
		const repeated: string[] = [];
		for (const { meaning, word } of entries) {
			const key = normalizeWord(word);
			if (seen.has(key)) repeated.push(`${word} (${seen.get(key)} and ${meaning})`);
			seen.set(key, meaning);
		}
		expect(repeated).toEqual([]);
	});

	it('never ignores a word another list uses', () => {
		const used = new Set(
			Object.values(WORD_LISTS).flatMap((other) => Object.values(other.words).flat().map(normalizeWord))
		);
		expect((list.ignore ?? []).filter((word) => used.has(normalizeWord(word)))).toEqual([]);
	});
});

describe('meanings', () => {
	it('falls back only to meanings that exist', () => {
		for (const meaning of MEANING_NAMES) {
			const fallback = MEANINGS[meaning].fallback;
			if (fallback) expect(MEANING_NAMES).toContain(fallback);
		}
	});

	it('gives each emoji to one meaning', () => {
		const emoji = MEANING_NAMES.flatMap((meaning) => MEANINGS[meaning].emoji);
		expect(new Set(emoji).size).toBe(emoji.length);
	});
});
