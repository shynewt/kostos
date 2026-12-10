// Catalan
import type { WordList } from '../meanings';

export default {
	ignore: ['el', 'la', 'els', 'les', 'de', 'del', 'dels', 'al', 'als', 'pel', 'en', 'amb', 'sense', 'un', 'una', 'uns', 'unes', 'meu', 'que'],
	words: {
		groceries: ['supermercat', 'súper', 'mercat', 'compra', 'fleca', 'forn', 'pa', 'fruita', 'fruiteria', 'verdura', 'carnisseria', 'peixateria', 'llet', 'ous', 'queviures'],
		restaurants: ['restaurant', 'sopar', 'dinar', 'esmorzar', 'berenar', 'menú', 'tapa', 'cafè', 'entrepà', 'pizza', 'hamburguesa'],
		drinks: ['bar', 'cervesa', 'canya', 'copa', 'vi', 'vermut', 'cava', 'xupito', 'beguda'],
		transport: ['taxi', 'autobús', 'bus', 'tren', 'vol', 'avió', 'metro', 'tramvia', 'ferri', 'aeroport', 'transport', 'rodalies', 'bici', 'patinet'],
		car: ['cotxe', 'benzina', 'gasoil', 'dièsel', 'gasolinera', 'peatge', 'parking', 'aparcament'],
		lodging: ['allotjament', 'hotel', 'hostal', 'apartament', 'alberg', 'càmping', 'habitació', 'lloguer'],
		activities: ['activitat', 'oci', 'museu', 'concert', 'cinema', 'teatre', 'entrada', 'excursió', 'visita', 'festa', 'discoteca', 'festival', 'esquí', 'forfet', 'espectacle', 'partit', 'piscina'],
		shopping: ['roba', 'sabata', 'regal'],
		health: ['salut', 'farmàcia', 'metge', 'medicament', 'dentista', 'hospital', 'urgències', 'clínica'],
		bills: ['factura', 'llum', 'electricitat', 'internet', 'wifi', 'fibra', 'butà', 'gas', 'assegurança']
	}
} satisfies WordList;
