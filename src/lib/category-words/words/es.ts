// Spanish
import type { WordList } from '../meanings';

export default {
	ignore: ['el', 'la', 'los', 'las', 'lo', 'de', 'del', 'al', 'en', 'con', 'sin', 'para', 'por', 'un', 'una', 'unos', 'unas', 'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'que'],
	words: {
		groceries: ['supermercado', 'súper', 'hipermercado', 'mercado', 'compra', 'panadería', 'pan', 'fruta', 'frutería', 'verdura', 'carnicería', 'pescadería', 'leche', 'huevo', 'despensa', 'comestibles', 'ultramarinos'],
		restaurants: ['restaurante', 'cena', 'comida', 'almuerzo', 'desayuno', 'merienda', 'menú', 'tapa', 'pincho', 'pintxo', 'ración', 'café', 'cafetería', 'bocadillo', 'hamburguesa', 'pizza', 'chiringuito', 'churro'],
		drinks: ['bar', 'cerveza', 'caña', 'copa', 'vino', 'vermut', 'cubata', 'chupito', 'sangría', 'cava', 'mojito', 'birra', 'bebida'],
		transport: ['taxi', 'autobús', 'bus', 'tren', 'vuelo', 'avión', 'metro', 'tranvía', 'ferry', 'aeropuerto', 'transporte', 'cercanías', 'bici', 'patinete'],
		car: ['coche', 'gasolina', 'gasoil', 'gasóleo', 'diésel', 'gasolinera', 'peaje', 'parking', 'aparcamiento'],
		lodging: ['alojamiento', 'hotel', 'hostal', 'apartamento', 'albergue', 'camping', 'habitación', 'alquiler', 'parador'],
		activities: ['actividad', 'ocio', 'museo', 'concierto', 'cine', 'teatro', 'entrada', 'excursión', 'visita', 'fiesta', 'discoteca', 'festival', 'esquí', 'forfait', 'tour', 'espectáculo', 'partido', 'bolera', 'piscina', 'zoo', 'acuario'],
		shopping: ['compras', 'ropa', 'zapato', 'zapatilla', 'regalo', 'recuerdo'],
		health: ['salud', 'farmacia', 'médico', 'medicina', 'medicamento', 'dentista', 'hospital', 'urgencias', 'clínica', 'fisio'],
		bills: ['factura', 'luz', 'electricidad', 'internet', 'wifi', 'fibra', 'butano', 'gas', 'seguro']
	}
} satisfies WordList;
