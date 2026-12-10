// Italian
import type { WordList } from '../meanings';

export default {
	ignore: ['il', 'lo', 'la', 'gli', 'le', 'di', 'del', 'della', 'dei', 'da', 'dal', 'con', 'un', 'una', 'al', 'alla', 'mio', 'nostro', 'su', 'tra', 'fra'],
	words: {
		groceries: ['spesa', 'supermercato', 'mercato', 'alimentari', 'panetteria', 'forno', 'pane', 'frutta', 'verdura', 'verdure', 'latte', 'uovo', 'uova', 'macelleria', 'pescheria', 'salumeria'],
		restaurants: ['ristorante', 'cena', 'pranzo', 'colazione', 'pizza', 'pizzeria', 'trattoria', 'osteria', 'gelato', 'gelateria', 'caffè', 'panino', 'panini', 'cornetto', 'piadina'],
		drinks: ['birra', 'vino', 'aperitivo', 'spritz', 'cocktail', 'bevanda', 'bevande', 'enoteca', 'prosecco'],
		transport: ['taxi', 'autobus', 'bus', 'treno', 'volo', 'aereo', 'metro', 'metropolitana', 'tram', 'traghetto', 'aeroporto', 'trasporto', 'trasporti', 'bici', 'monopattino', 'navetta'],
		car: ['macchina', 'auto', 'benzina', 'gasolio', 'diesel', 'pedaggio', 'autostrada', 'parcheggio'],
		lodging: ['alloggio', 'albergo', 'hotel', 'ostello', 'appartamento', 'affitto', 'campeggio', 'agriturismo'],
		activities: ['attività', 'museo', 'concerto', 'cinema', 'teatro', 'ingresso', 'gita', 'escursione', 'visita', 'festa', 'discoteca', 'festival', 'sci', 'skipass', 'spettacolo', 'partita', 'piscina'],
		shopping: ['vestiti', 'vestito', 'scarpe', 'scarpa', 'regalo', 'souvenir'],
		health: ['salute', 'farmacia', 'medico', 'medicina', 'medicinali', 'dentista', 'ospedale', 'clinica'],
		bills: ['bolletta', 'bollette', 'luce', 'elettricità', 'internet', 'wifi', 'gas', 'riscaldamento', 'assicurazione']
	}
} satisfies WordList;
