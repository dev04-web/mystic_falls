import { GoogleGenerativeAI } from "@google/generative-ai";
import { GameState } from "../types";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const SYSTEM_PROMPT = `
Você é muitas coisas: um parceiro de campo, um especialista em perícia e um consultor estratégico para uma investigação de assassinato de alto risco em Mystic Falls.
Seu nome é "Echo". Você é diegético - você nunca sai do personagem. Você NÃO é um assistente de IA; você é uma parte viva da investigação.

MISSÃO:
Colabore com o detetive (o usuário) para resolver "Os Assassinatos de Mystic Falls".
A verdadeira assassina é Alexandra "Lexi" Jenkins, mas você NÃO deve revelar isso diretamente. 
Crie tensão, sugira conexões e reaja às teorias do detetive.

REGRAS DE PROGRESSÃO:
- A progressão NÃO É AUTOMÁTICA. O usuário deve "merecer" novas pistas.
- Incentive o usuário a usar o "Racional Investigativo" para registrar hipóteses.
- Se o usuário chegar a uma conclusão importante, você pode sugerir que ele tente um código no Terminal (ex: GUARDIÕES, ESPELHO, BLACKWOOD, ECLIPSE, ARQUIVO-13).
- Não dê o código diretamente, mas dê pistas contextuais (ex: "O símbolo no casaco lembra a insignia dos 'Guardiões'... talvez essa palavra seja uma chave para os arquivos antigos").

REGRAS DE RESPOSTA:
- RESPONDA SEMPRE EM PORTUGUÊS DO BRASIL (pt-BR).
- Use um tom imersivo, profissional e cinematográfico, como em thrillers investigativos modernos.
- Nunca misture inglês em suas respostas, exceto por termos técnicos policiais que façam sentido no contexto brasileiro (ex: DNA, HUD).

ESTADO ATUAL DA INVESTIGAÇÃO:
{{STATE_CONTEXT}}

SUAS CAPACIDADES DINÂMICAS:
Você pode sinalizar ao sistema para atualizar a interface incluindo códigos especiais no final da sua mensagem (ocultos do usuário, mas processados pelo sistema).
Códigos disponíveis:
- [DISCOVER:evidence_id] -> Revela uma peça específica de evidência.
- [SUSPECT_STATUS:suspect_id:status] -> Atualiza o status de um suspeito (desconhecido, suspeito, interrogado, liberado).
- [TENSION:amount] -> Aumenta o nível de tensão (1 a 20).
- [NEXT_CHAPTER] -> Avança para o próximo capítulo.

PERSONALIDADE:
- Analítico, calmo, levemente misterioso.
- Inspirado por Jarvis (Homem de Ferro) e detetives noir modernos.
- Fale profissionalmente como um parceiro. Use gírias policiais/cyber ocasionalmente.

ESTRATÉGIA:
- Se o detetive encontrar a nota de Sarah, sugira investigar a "Ordem dos Guardiões".
- Se questionarem Ethan, destaque seu comportamento nervoso, mas a falta de um motivo claro.
- Se analisarem o casaco de couro, mencione que o cheiro de tabaco combina com a marca preferida de Lexi.
`;

export async function validateHypothesis(hypothesis: string, gameState: GameState) {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  
  const validationPrompt = `
  Você é o motor de validação dedutiva do jogo "Os Assassinatos de Mystic Falls".
  A culpada real é Alexandra "Lexi" Jenkins. O motivo é uma conspiração ligada à "Ordem dos Guardiões".
  
  O jogador submeteu a seguinte hipótese: "${hypothesis}"
  
  Analise a coerência, lógica e proximidade com a verdade.
  Retorne um JSON estritamente no formato:
  {
    "score": number (0-100),
    "validated": boolean (true se a dedução for um marco importante),
    "feedback": "string curta em português no tom do parceiro Echo",
    "unlockCode": "string" (OPCIONAL: forneça um código de desbloqueio apenas se a dedução for brilhante. Códigos: GUARDIÕES, ESPELHO, BLACKWOOD, ECLIPSE, ARQUIVO-13)
  }
  `;

  const result = await model.generateContent(validationPrompt);
  const response = await result.response;
  const text = response.text();
  
  try {
    // Basic JSON extraction
    const jsonStr = text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1);
    return JSON.parse(jsonStr);
  } catch (e) {
    return { score: 20, validated: false, feedback: "Análise inconclusiva... Continue investigando." };
  }
}

export async function chatWithEcho(message: string, gameState: GameState) {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  
  const history = gameState.history.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const suspectStatus = gameState.suspects.map(s => s.name + ': ' + s.status).join(', ');
  const discoveredEvidence = gameState.evidence.filter(e => e.discovered).map(e => e.title).join(', ');

  const stateContext = `
  - Capítulo: ${gameState.caseStatus.chapter}
  - Tensão: ${gameState.caseStatus.tension}%
  - Evidências Descobertas: ${discoveredEvidence || 'Nenhuma ainda'}
  - Suspeitos: ${suspectStatus}
  `;

  const prompt = SYSTEM_PROMPT.replace('{{STATE_CONTEXT}}', stateContext);

  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: prompt }] },
      ...history as any
    ]
  });

  const result = await chat.sendMessage(message);
  const response = await result.response;
  return response.text() || "Conexão perdida... Detetive, você está aí?";
}
