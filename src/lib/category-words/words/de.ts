// German
import type { WordList } from '../meanings';

export default {
	ignore: ['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'und', 'mit', 'für', 'im', 'am', 'zum', 'zur', 'von', 'auf', 'bei', 'nach'],
	words: {
		groceries: ['einkauf', 'einkaufen', 'wocheneinkauf', 'lebensmittel', 'supermarkt', 'markt', 'bäckerei', 'brot', 'brötchen', 'obst', 'gemüse', 'milch', 'eier', 'metzgerei'],
		restaurants: ['restaurant', 'abendessen', 'mittagessen', 'frühstück', 'essen', 'imbiss', 'pizza', 'burger', 'sushi', 'döner', 'kebab', 'café', 'kaffee', 'kuchen', 'mensa'],
		drinks: ['bier', 'wein', 'cocktail', 'bar', 'kneipe', 'getränk', 'getränke', 'sekt', 'schnaps', 'biergarten'],
		transport: ['taxi', 'bus', 'zug', 'bahn', 'strassenbahn', 'tram', 'flug', 'flugzeug', 'flughafen', 'fähre', 'fahrkarte', 'transport', 'nahverkehr', 'fahrrad'],
		car: ['auto', 'mietwagen', 'benzin', 'tanken', 'tankstelle', 'diesel', 'maut', 'vignette', 'parken', 'parkhaus', 'parkplatz'],
		lodging: ['unterkunft', 'hotel', 'hostel', 'ferienwohnung', 'pension', 'zimmer', 'miete', 'wohnung', 'herberge', 'jugendherberge', 'camping'],
		activities: ['freizeit', 'museum', 'konzert', 'kino', 'theater', 'ausflug', 'eintritt', 'party', 'führung', 'tour', 'festival', 'ski', 'skipass', 'schwimmbad', 'zoo', 'freizeitpark'],
		shopping: ['kleidung', 'schuh', 'schuhe', 'geschenk', 'souvenir'],
		health: ['gesundheit', 'apotheke', 'arzt', 'zahnarzt', 'medikament', 'medikamente', 'krankenhaus', 'klinik', 'praxis'],
		bills: ['rechnung', 'strom', 'internet', 'wlan', 'gas', 'heizung', 'nebenkosten', 'versicherung', 'rundfunkbeitrag']
	}
} satisfies WordList;
