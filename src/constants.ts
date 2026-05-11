import { Suspect, Evidence } from './types';

export const INITIAL_SUSPECTS: Suspect[] = [
  {
    id: 'lexi',
    name: 'Alexandra "Lexi" Jenkins',
    role: 'Socialite / Marchande de Arte',
    description: 'Uma socialite influente com laços profundos com a elite da cidade. Sempre vista nos eventos mais exclusivos.',
    portraitUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
    suspicionLevel: 10,
    status: 'unknown',
  },
  {
    id: 'ethan',
    name: 'Ethan Blackwood',
    role: 'Ex-presidiário / Mecânico',
    description: 'Um homem com passado turbulento que retornou recentemente a Mystic Falls. Foi visto perto da cena do primeiro assassinato.',
    portraitUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    suspicionLevel: 30,
    status: 'unknown',
  },
  {
    id: 'olivia',
    name: 'Olivia Pierce',
    role: 'Bibliotecária / Historiadora',
    description: 'Especialista na história de Mystic Falls. Parece saber mais sobre a "Ordem dos Guardiões" do que demonstra.',
    portraitUrl: 'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=800&q=80',
    suspicionLevel: 20,
    status: 'unknown',
  },
];

export const ALL_EVIDENCE: Evidence[] = [
  {
    id: 'casaco-couro-preto',
    title: 'Casaco de Couro Preto',
    description: 'Um casaco de couro preto pesado encontrado descartado perto da segunda cena do crime. Cheira a chuva velha e tabaco barato.',
    type: 'object',
    discovered: true,
    discoveryMethod: 'search',
    timestamp: 'Noite 1, 23h15',
  },
  {
    id: 'nota-criptica-sarah',
    title: 'Nota Críptica de Sarah',
    description: 'Um bilhete encontrado no bolso de Sarah Lee. Contém um símbolo estranho: um olho dentro de um triângulo.',
    type: 'document',
    discovered: false,
    discoveryMethod: 'ai_analysis',
    timestamp: 'Noite 1, 01h30',
  },
  {
    id: 'substancia-desconhecida',
    title: 'Substância Azul Desconhecida',
    description: 'Um resíduo azul brilhante encontrado nos lábios das vítimas. A análise preliminar sugere que é sintético.',
    type: 'forensic',
    discovered: false,
    discoveryMethod: 'search',
    timestamp: 'Noite 2, 09h00',
  },
  {
    id: 'relogio-quebrado',
    title: 'Relógio Quebrado de Ryan',
    description: 'Um relógio de luxo que parou exatamente às 23h42. O cristal está estilhaçado.',
    type: 'object',
    discovered: false,
    discoveryMethod: 'search',
    timestamp: 'Noite 1, 23h42',
  },
  {
    id: 'arquivo-guardioes',
    title: 'Dossiê: Ordem dos Guardiões',
    description: 'Um arquivo antigo e empoeirado detalhando uma sociedade secreta que operava em Mystic Falls no século XIX.',
    type: 'document',
    discovered: false,
    discoveryMethod: 'ai_analysis',
    timestamp: '1864 (Arquivo Histórico)',
    requiredCode: 'GUARDIÕES'
  },
  {
    id: 'transmissao-digital',
    title: 'Transmissão Criptografada',
    description: 'Uma série de pacotes de dados interceptados de uma rede privada. Precisa de uma chave de descriptografia.',
    type: 'digital',
    discovered: false,
    discoveryMethod: 'ai_analysis',
    timestamp: 'Hoje, 02h45',
    requiredCode: 'ECLIPSE'
  },
];
