// Portuguese
import type { WordList } from '../meanings';

export default {
	ignore: ['os', 'as', 'ou', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'um', 'uma', 'com', 'para', 'por', 'ao', 'meu', 'minha'],
	words: {
		groceries: ['supermercado', 'mercado', 'mercearia', 'feira', 'padaria', 'pão', 'fruta', 'legume', 'verdura', 'leite', 'ovo', 'talho', 'açougue', 'hortifruti'],
		restaurants: ['restaurante', 'jantar', 'almoço', 'lanche', 'café', 'pastelaria', 'petisco', 'pizza', 'hambúrguer', 'sushi', 'churrasco', 'tasca', 'marisqueira'],
		drinks: ['bar', 'cerveja', 'vinho', 'caipirinha', 'bebida', 'chopp'],
		transport: ['táxi', 'autocarro', 'ônibus', 'comboio', 'trem', 'voo', 'avião', 'metro', 'elétrico', 'aeroporto', 'transporte', 'bicicleta', 'trotinete'],
		car: ['carro', 'gasolina', 'gasóleo', 'diesel', 'combustível', 'portagem', 'pedágio', 'estacionamento'],
		lodging: ['alojamento', 'hospedagem', 'hotel', 'hostel', 'apartamento', 'aluguel', 'pousada', 'campismo'],
		activities: ['lazer', 'museu', 'concerto', 'cinema', 'teatro', 'ingresso', 'passeio', 'excursão', 'festa', 'discoteca', 'festival', 'atividade', 'espetáculo'],
		shopping: ['roupa', 'sapato', 'presente', 'prenda', 'lembrança'],
		health: ['saúde', 'farmácia', 'médico', 'remédio', 'medicamento', 'dentista', 'hospital', 'clínica'],
		bills: ['conta', 'luz', 'eletricidade', 'internet', 'wifi', 'gás', 'seguro']
	}
} satisfies WordList;
