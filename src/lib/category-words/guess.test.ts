import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES, type Category } from '$lib/types';
import { guessCategoryFromWords } from './guess';

const guess = (text: string, categories: Category[] = DEFAULT_CATEGORIES) => guessCategoryFromWords(text, categories);
const withExtra = (...extra: Category[]) => [...DEFAULT_CATEGORIES, ...extra];

describe('guessCategoryFromWords with the starting categories', () => {
	it('understands each language', () => {
		expect(guess('Weekly groceries')).toBe('cat-groceries');
		expect(guess('Cena en el centro')).toBe('cat-restaurants');
		expect(guess('Sopar amb Alice')).toBe('cat-restaurants');
		expect(guess('Billets de train')).toBe('cat-transport');
		expect(guess('Biglietti del museo')).toBe('cat-activities');
		expect(guess('Hotel in Lisbon')).toBe('cat-lodging');
		expect(guess('Abendessen')).toBe('cat-restaurants');
		expect(guess('Jantar com o Bob')).toBe('cat-restaurants');
	});

	it('knows shop and travel brands', () => {
		expect(guess('Mercadona')).toBe('cat-groceries');
		expect(guess('Ryanair to Porto')).toBe('cat-transport');
		expect(guess('Airbnb')).toBe('cat-lodging');
	});

	it('ignores case, accents and plurals', () => {
		expect(guess('CAFÉ')).toBe('cat-restaurants');
		expect(guess('Huevos y leche')).toBe('cat-groceries');
		expect(guess('Taxis')).toBe('cat-transport');
		expect(guess('Œufs')).toBe('cat-groceries');
	});

	it('uses the closest category when the group has none for the exact meaning', () => {
		expect(guess('Cañas')).toBe('cat-restaurants');
		expect(guess('Peaje autopista')).toBe('cat-transport');
	});

	it('guesses nothing when no category fits', () => {
		expect(guess('Farmacia')).toBeNull();
		expect(guess('Something for Charlie')).toBeNull();
		expect(guess('')).toBeNull();
	});

	it('guesses nothing when the words point two ways', () => {
		expect(guess('Taxi to the restaurant')).toBeNull();
	});

	it('skips a word the languages disagree on', () => {
		// fuel in English, the gas bill in Spanish
		expect(guess('Gas')).toBeNull();
		// a phone plan in French, a ski pass in Spanish
		expect(guess('Forfait mobile')).toBeNull();
		// English classes, French groceries
		expect(guess('Cooking courses')).toBeNull();
		expect(guess('Courses Carrefour')).toBe('cat-groceries');
	});

	it('guesses nothing when a word points to a category the group lacks', () => {
		expect(guess('Visita médico')).toBeNull();
		expect(guess('Uber Eats')).toBeNull();
	});
});

describe('guessCategoryFromWords with a group’s own categories', () => {
	it('follows a starting category that was renamed', () => {
		const renamed = DEFAULT_CATEGORIES.map((c) => (c.id === 'cat-groceries' ? { ...c, name: 'Súper' } : c));
		expect(guess('Lidl', renamed)).toBe('cat-groceries');
	});

	it('recognises a category by its emoji', () => {
		const drinks = { id: 'c-drinks', name: 'Bebidas', emoji: '🍺' };
		expect(guess('Cervezas', withExtra(drinks))).toBe('c-drinks');
	});

	it('recognises a category by its name in any language', () => {
		const pharmacy = { id: 'c-health', name: 'Salud', emoji: '❤️' };
		expect(guess('Farmacia', withExtra(pharmacy))).toBe('c-health');
	});

	it('matches emoji with or without the invisible emoji style mark', () => {
		const lodging = DEFAULT_CATEGORIES.map((c) => (c.id === 'cat-lodging' ? { ...c, name: 'Stay', emoji: '🛏' } : c));
		expect(guess('Hostal', lodging)).toBe('cat-lodging');
	});

	it('ignores a word of a category name that the languages disagree on', () => {
		const utilities = { id: 'c-utilities', name: 'Luz y gas', emoji: '💡' };
		expect(guess('Gasolina', withExtra(utilities))).toBe('cat-transport');
		expect(guess('Factura de la luz', withExtra(utilities))).toBe('c-utilities');
	});

	it('picks a category named in the description, even one no list knows', () => {
		const dog = { id: 'c-dog', name: 'Dog', emoji: '🐕' };
		expect(guess('Dog food', withExtra(dog))).toBe('c-dog');
	});

	it('does not match a category name on little words like "de"', () => {
		const office = { id: 'c-office', name: 'Material de oficina', emoji: '📎' };
		expect(guess('Cena de empresa', withExtra(office))).toBe('cat-restaurants');
	});
});
