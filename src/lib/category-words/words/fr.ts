// French
import type { WordList } from '../meanings';

export default {
	ignore: ['le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'au', 'aux', 'et', 'ou', 'en', 'pour', 'avec', 'chez', 'mon', 'ma', 'mes', 'notre', 'nos', 'sur', 'par'],
	words: {
		groceries: ['courses', 'supermarché', 'hypermarché', 'supérette', 'marché', 'épicerie', 'boulangerie', 'pain', 'baguette', 'fruit', 'légume', 'lait', 'œuf', 'boucherie', 'primeur'],
		restaurants: ['restaurant', 'resto', 'dîner', 'déjeuner', 'repas', 'brasserie', 'pizza', 'burger', 'sushi', 'kebab', 'café', 'croissant', 'crêperie', 'crêpe', 'sandwich'],
		drinks: ['bar', 'bière', 'vin', 'cocktail', 'apéro', 'apéritif', 'verre', 'pinte', 'boisson', 'champagne'],
		transport: ['taxi', 'bus', 'train', 'vol', 'avion', 'métro', 'tram', 'navette', 'ferry', 'aéroport', 'transport', 'gare', 'rer', 'tgv', 'vélo', 'trottinette', 'autocar'],
		car: ['voiture', 'essence', 'carburant', 'gazole', 'diesel', 'péage', 'parking', 'stationnement'],
		lodging: ['logement', 'hébergement', 'hôtel', 'auberge', 'gîte', 'appartement', 'chambre', 'camping', 'loyer'],
		activities: ['activité', 'loisirs', 'musée', 'concert', 'cinéma', 'théâtre', 'spectacle', 'excursion', 'visite', 'fête', 'soirée', 'festival', 'ski', 'entrée', 'piscine', 'zoo'],
		shopping: ['shopping', 'vêtement', 'habits', 'chaussure', 'cadeau', 'souvenir'],
		health: ['santé', 'pharmacie', 'médecin', 'docteur', 'médicament', 'dentiste', 'hôpital', 'clinique', 'kiné'],
		bills: ['facture', 'forfait', 'électricité', 'internet', 'wifi', 'gaz', 'chauffage', 'assurance']
	}
} satisfies WordList;
