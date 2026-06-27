const OpenAI = require('openai');

const ANALYSIS_SCHEMA = {
  name: 'job_analysis',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      matchScore: {
        type: 'number',
        description: 'Ocena dopasowania od 0 do 100',
      },
      justification: {
        type: 'string',
        description: 'Krótkie uzasadnienie oceny dopasowania',
      },
      strengths: {
        type: 'array',
        items: { type: 'string' },
        description: 'Mocne strony kandydata względem oferty',
      },
      missingSkills: {
        type: 'array',
        items: { type: 'string' },
        description: 'Brakujące umiejętności względem wymagań',
      },
      cvSuggestions: {
        type: 'array',
        items: { type: 'string' },
        description: 'Sugestie zmian w CV',
      },
      recruiterMessage: {
        type: 'string',
        description: 'Krótka wiadomość do rekrutera',
      },
      coverLetter: {
        type: 'string',
        description: 'List motywacyjny dopasowany do oferty',
      },
      decision: {
        type: 'string',
        enum: ['aplikować', 'zastanowić się', 'odpuścić'],
        description: 'Rekomendacja: aplikować, zastanowić się lub odpuścić',
      },
    },
    required: [
      'matchScore',
      'justification',
      'strengths',
      'missingSkills',
      'cvSuggestions',
      'recruiterMessage',
      'coverLetter',
      'decision',
    ],
    additionalProperties: false,
  },
};

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('Brak klucza OPENAI_API_KEY w pliku .env');
  }
  return new OpenAI({ apiKey });
}

function formatJobData(jobData) {
  const fields = [
    ['Tytuł', jobData.title],
    ['Firma', jobData.company],
    ['Lokalizacja', jobData.location],
    ['Wynagrodzenie', jobData.salary],
    ['URL', jobData.url],
    ['Opis', jobData.description],
    ['Wymagania', jobData.requirements],
    ['Benefity', jobData.benefits],
  ];

  return fields
    .filter(([, value]) => value && String(value).trim())
    .map(([label, value]) => `${label}:\n${String(value).trim()}`)
    .join('\n\n');
}

function validateAnalysis(analysis) {
  const required = [
    'matchScore',
    'justification',
    'strengths',
    'missingSkills',
    'cvSuggestions',
    'recruiterMessage',
    'coverLetter',
    'decision',
  ];

  for (const field of required) {
    if (analysis[field] === undefined || analysis[field] === null) {
      throw new Error(`Niepełna odpowiedź modelu: brak pola "${field}"`);
    }
  }

  if (typeof analysis.matchScore !== 'number' || analysis.matchScore < 0 || analysis.matchScore > 100) {
    throw new Error('Nieprawidłowa ocena dopasowania (matchScore)');
  }

  const validDecisions = ['aplikować', 'zastanowić się', 'odpuścić'];
  if (!validDecisions.includes(analysis.decision)) {
    throw new Error('Nieprawidłowa wartość pola decision');
  }

  return analysis;
}

async function analyzeJob(profileText, jobData) {
  const client = getClient();
  const model = process.env.OPENAI_MODEL || 'gpt-5.4';

  const systemPrompt = `Jesteś doświadczonym doradcą kariery. Porównujesz profil kandydata z ofertą pracy.
Odpowiadaj po polsku. Bądź konkretny i praktyczny.
Ocena dopasowania (matchScore) powinna odzwierciedlać realne dopasowanie umiejętności, doświadczenia i preferencji kandydata do wymagań oferty.
Pole decision musi być jedną z wartości: "aplikować", "zastanowić się", "odpuścić".`;

  const userPrompt = `Profil kandydata:\n\n${profileText}\n\n---\n\nOferta pracy:\n\n${formatJobData(jobData)}`;

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: ANALYSIS_SCHEMA,
    },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('Pusta odpowiedź z OpenAI API');
  }

  let analysis;
  try {
    analysis = JSON.parse(content);
  } catch {
    throw new Error('Nie udało się sparsować odpowiedzi modelu jako JSON');
  }

  return validateAnalysis(analysis);
}

module.exports = { analyzeJob };
