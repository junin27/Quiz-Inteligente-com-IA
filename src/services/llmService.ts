import type { QuizQuestion } from '../types/quiz.types';

const MOCK_QUESTIONS: Record<string, QuizQuestion[]> = {
  python: [
    {
      id: 'py-1',
      questionText: 'Qual é o resultado de len([1, 2, 3]) em Python?',
      options: ['2', '3', '4', 'Erro'],
      correctOptionIndex: 1,
      explanation: 'A função len() retorna o número de itens em um objeto de contêiner, como uma lista. Portanto, len([1, 2, 3]) retorna 3.'
    },
    {
      id: 'py-2',
      questionText: 'Como você define uma função em Python?',
      options: ['function minhaFuncao():', 'def minhaFuncao():', 'void minhaFuncao():', 'define minhaFuncao():'],
      correctOptionIndex: 1,
      explanation: 'Em Python, a palavra-chave "def" é usada para declarar e iniciar a definição de uma função.'
    },
    {
      id: 'py-3',
      questionText: 'Qual destas estruturas é mutável?',
      options: ['Tupla', 'String', 'Lista', 'Frozenset'],
      correctOptionIndex: 2,
      explanation: 'As listas em Python são mutáveis, o que significa que seus elementos podem ser alterados após a criação, diferentemente de tuplas e strings.'
    },
    {
      id: 'py-4',
      questionText: 'O que o método .pop() faz em uma lista?',
      options: ['Adiciona um item no início', 'Remove e retorna o último item', 'Limpa a lista toda', 'Ordena a lista'],
      correctOptionIndex: 1,
      explanation: 'O método .pop() por padrão remove e retorna o último item de uma lista caso nenhum índice seja especificado.'
    },
    {
      id: 'py-5',
      questionText: 'Qual palavra-chave é usada para tratar exceções em Python?',
      options: ['catch', 'except', 'try', 'handle'],
      correctOptionIndex: 1,
      explanation: 'O bloco try-except é utilizado em Python para capturar e tratar exceções lançadas durante a execução do código.'
    }
  ],
  historia: [
    {
      id: 'hist-1',
      questionText: 'Quem foi o primeiro presidente do Brasil?',
      options: ['Getúlio Vargas', 'Marechal Deodoro da Fonseca', 'Dom Pedro II', 'Prudente de Morais'],
      correctOptionIndex: 1,
      explanation: 'Marechal Deodoro da Fonseca proclamou a República e governou provisoriamente, tornando-se o primeiro presidente brasileiro.'
    },
    {
      id: 'hist-2',
      questionText: 'Em que ano iniciou-se a Segunda Guerra Mundial?',
      options: ['1914', '1939', '1945', '1918'],
      correctOptionIndex: 1,
      explanation: 'A Segunda Guerra Mundial começou em 1 de setembro de 1939, com a invasão da Polônia pela Alemanha nazista.'
    },
    {
      id: 'hist-3',
      questionText: 'Qual civilização construiu as pirâmides de Gizé?',
      options: ['Romana', 'Grega', 'Egípcia', 'Asteca'],
      correctOptionIndex: 2,
      explanation: 'As pirâmides de Gizé foram erguidas no Antigo Egito como túmulos monumentais para os faraós.'
    }
  ],
  biologia: [
    {
      id: 'bio-1',
      questionText: 'Qual organela celular é responsável pela produção de energia (ATP)?',
      options: ['Complexo de Golgi', 'Ribossomo', 'Mitocôndria', 'Lisossomo'],
      correctOptionIndex: 2,
      explanation: 'A mitocôndria realiza a respiração celular, gerando moléculas de ATP, a moeda energética das células.'
    },
    {
      id: 'bio-2',
      questionText: 'Qual gás é consumido pelas plantas na fotossíntese?',
      options: ['Oxigênio', 'Nitrogênio', 'Dióxido de Carbono (CO2)', 'Hélio'],
      correctOptionIndex: 2,
      explanation: 'Durante a fotossíntese, as plantas fixam o dióxido de carbono da atmosfera para produzir glicose e liberar oxigênio.'
    }
  ]
};

function generateFallbackQuestions(topic: string, count: number): QuizQuestion[] {
  const normalized = topic.toLowerCase().trim();
  const source = MOCK_QUESTIONS[normalized] || MOCK_QUESTIONS.python;
  
  // Clone and slice/repeat questions to match request count
  const results: QuizQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const original = source[i % source.length];
    results.push({
      ...original,
      id: `${original.id}-fallback-${i}`
    });
  }
  return results;
}

export async function validateApiKey(apiKey: string): Promise<{ valid: boolean; error?: string }> {
  if (apiKey === 'mock-key-for-testing') {
    return { valid: true };
  }
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'responder apenas OK' }] }],
          generationConfig: { maxOutputTokens: 5 }
        }),
      }
    );

    if (response.status === 400 || response.status === 403 || response.status === 401) {
      return { valid: false, error: 'Chave de API inválida para o modelo gemini-2.5-flash.' };
    }
    return response.ok ? { valid: true } : { valid: false, error: `Erro na validação (${response.status})` };
  } catch {
    return { valid: false, error: 'Não foi possível validar a chave. Verifique a conexão com a internet.' };
  }
}

export async function generateQuizQuestions(
  apiKey: string,
  topic: string,
  difficulty: string,
  count: number
): Promise<QuizQuestion[]> {
  if (apiKey === 'mock-key-for-testing' || !apiKey) {
    return generateFallbackQuestions(topic, count);
  }

  const prompt = `Gere exatamente ${count} perguntas de quiz exclusivas sobre o tópico "${topic}" com dificuldade "${difficulty}".
Cada pergunta deve conter 4 alternativas e apenas uma resposta correta.
Retorne APENAS um array JSON válido (sem markdown, sem blocos de código \`\`\`, sem texto adicional) no seguinte formato estruturado:
[
  {
    "id": "string-id-unico",
    "questionText": "Texto da pergunta aqui",
    "options": ["Opção A", "Opção B", "Opção C", "Opção D"],
    "correctOptionIndex": 0, // índice numérico de 0 a 3 representando qual das 4 opções é a correta
    "explanation": "Explicação curta do porquê ser a alternativa correta"
  }
]`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Erro na API do Gemini: ${response.statusText}`);
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Retorno vazio da API do Gemini.');
    }
    return JSON.parse(text) as QuizQuestion[];
  } catch (error) {
    console.warn('Falha na geração com IA, utilizando fallback local...', error);
    return generateFallbackQuestions(topic, count);
  }
}
