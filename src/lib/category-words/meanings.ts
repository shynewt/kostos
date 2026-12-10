/* The kinds of spending the word lists know about. A group's own categories are matched to these
 * by their name, their emoji or, for the starting set every group gets, their id. */

export type Meaning = 'groceries' | 'restaurants' | 'drinks' | 'transport' | 'car' | 'lodging' | 'activities' | 'shopping' | 'health' | 'bills';

type MeaningInfo = {
	/** the category every new group starts with for this meaning; it keeps its id when renamed */
	defaultCategoryId?: string;
	/** used when the group has no category for this meaning, so a beer still lands in Restaurants */
	fallback?: Meaning;
	emoji: string[];
};

export const MEANINGS: Record<Meaning, MeaningInfo> = {
	groceries: { defaultCategoryId: 'cat-groceries', emoji: ['🛒', '🥦', '🥕', '🍎', '🧺', '🥖', '🍞', '🥬', '🧀', '🥚', '🍌'] },
	restaurants: {
		defaultCategoryId: 'cat-restaurants',
		emoji: ['🍽️', '🍴', '🍕', '🍔', '🍝', '🍜', '🍣', '🌮', '🥘', '🍲', '🥗', '🍱', '☕', '🥐', '🍟', '🌯', '🥙']
	},
	drinks: { fallback: 'restaurants', emoji: ['🍺', '🍻', '🍷', '🍸', '🍹', '🥂', '🍾', '🥃', '🍶'] },
	transport: {
		defaultCategoryId: 'cat-transport',
		emoji: ['🚗', '🚕', '🚌', '🚆', '🚇', '🚊', '🚄', '✈️', '🛫', '🚲', '🛴', '⛴️', '🚢', '🚙', '🚖', '🚍', '🛵', '🚉']
	},
	car: { fallback: 'transport', emoji: ['⛽', '🅿️', '🚘'] },
	lodging: { defaultCategoryId: 'cat-lodging', emoji: ['🛏️', '🏨', '🏠', '🏡', '⛺', '🏕️', '🛌', '🏘️'] },
	activities: {
		defaultCategoryId: 'cat-activities',
		emoji: ['🎉', '🎟️', '🎫', '🎭', '🎬', '🎤', '🎳', '🎢', '🏄', '⛷️', '🎿', '🏖️', '🎡', '🎨', '🏛️', '🎾', '⚽']
	},
	shopping: { emoji: ['🛍️', '👕', '👗', '👟', '🎁'] },
	health: { emoji: ['💊', '🏥', '🩺', '⚕️', '🦷', '🩹'] },
	bills: { emoji: ['💡', '⚡', '🔌', '💧', '📶', '📡'] }
};

export const MEANING_NAMES = Object.keys(MEANINGS) as Meaning[];

/** One language's words (or the brand names shared by all of them). See README.md. */
export type WordList = {
	/** short words like "the" or "de" that say nothing about the category */
	ignore?: string[];
	words: Partial<Record<Meaning, string[]>>;
};
