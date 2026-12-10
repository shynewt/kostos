# Category word lists

When someone types what an expense was for, Kostos first looks at how their group filed similar descriptions before. If that gives no answer, it checks the words against the lists in [`words/`](words) to pick a category. "Cena" or "dinner" lands in Restaurants, and "Mercadona" in Groceries.

Each group has its own categories, so the lists don't name categories. They file words under a fixed set of meanings (groceries, restaurants, drinks, transport, car, lodging, activities, shopping, health and bills), listed in [`meanings.ts`](meanings.ts). A group's category gets a meaning from its name ("Supermercado"), its emoji (🛒) or, for the categories every group starts with, its original id, so renaming "Groceries" to "Súper" still works. If a group has no category for a meaning, Kostos guesses nothing, except that drinks fall back to restaurants and car costs to transport.

## Adding a language

1. Copy [`words/en.ts`](words/en.ts) to a file named after the language's [two-letter code](https://en.wikipedia.org/wiki/List_of_ISO_639_language_codes), like `words/nl.ts` for Dutch.
2. Replace the English words with yours. Write each word in its singular form, the way people type it, accents included. Kostos ignores case and accents, and it recognises plurals ending in "s", "es" or "ies". Add irregular plurals (like Italian "uova") as words of their own.
3. Add the short words that say nothing about the category ("the", "de", "und") to `ignore`, so they never match a category's name.
4. Run `npm test`. It checks every list: one word per entry, each word under one meaning only, and no ignored word that another list uses.

That's all. Every file in `words/` is loaded by itself, so nothing else needs to change. Shop, airline and service names that work across languages go in [`words/brands.ts`](words/brands.ts).

## What makes a good word

- A word people actually write in an expense: "taxi", "súper", "Lidl". Category names are worth adding too ("salud", "ocio"), since that's how groups name their own categories.
- One clear meaning. "Ticket" could be a train or a concert, so it's left out. A word that means different things in different languages, like "gas" (fuel in English, the gas bill in Spanish), is allowed: Kostos skips it when guessing.
- Single words only. Descriptions are compared word by word, so "ice cream" can't match as a phrase.
