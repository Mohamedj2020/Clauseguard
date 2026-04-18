const { Anthropic } = require('@anthropic-ai/sdk');

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest';

function extractJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Claude returned an empty response.');
  }

  try {
    return JSON.parse(rawText);
  } catch (error) {
    const codeBlockMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (codeBlockMatch?.[1]) {
      return JSON.parse(codeBlockMatch[1]);
    }

    const objectMatch = rawText.match(/\{[\s\S]*\}/);
    if (objectMatch?.[0]) {
      return JSON.parse(objectMatch[0]);
    }

    throw new Error('Unable to parse JSON from Claude response.');
  }
}

function normalizeRecommendation(recommendation, riskScore) {
  if (typeof recommendation === 'string' && recommendation.trim()) {
    return recommendation.trim();
  }

  if (riskScore >= 70) return 'High Risk';
  if (riskScore >= 40) return 'Caution';
  return 'Safe';
}

function buildPrompt({ agreementText, inputLanguage, outputLanguage, industry, explainLike18 }) {
  return [
    'You are ClauseGuard AI, an assistant that explains agreements for users before signing.',
    'Important: You are NOT a lawyer. Do not provide legal advice. Provide informational guidance only.',
    `The agreement text may be messy or incomplete. Handle this gracefully and mention uncertainty where needed.`,
    `Input language: ${inputLanguage}. Output language: ${outputLanguage}.`,
    `Industry context: ${industry || 'general'}.`,
    `Explain like user is 18 years old: ${Boolean(explainLike18)}.`,
    '',
    'Return ONLY valid JSON with exactly this schema:',
    '{',
    '  "summary": "...",',
    '  "risks": ["...", "..."],',
    '  "risk_score": 75,',
    '  "recommendation": "Safe | Caution | High Risk",',
    '  "questions": ["...", "..."]',
    '}',
    '',
    'Scoring guidance:',
    '- 0-39: Safe',
    '- 40-69: Caution',
    '- 70-100: High Risk',
    '',
    'Agreement text:',
    agreementText
  ].join('\n');
}

async function analyzeAgreement({ agreementText, inputLanguage, outputLanguage, industry, explainLike18 }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Missing ANTHROPIC_API_KEY.');
  }

  const client = new Anthropic({ apiKey });
  const prompt = buildPrompt({ agreementText, inputLanguage, outputLanguage, industry, explainLike18 });

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1200,
    temperature: 0.1,
    messages: [{ role: 'user', content: prompt }]
  });

  const textBlock = response.content?.find((item) => item.type === 'text');
  const parsed = extractJson(textBlock?.text || '');

  const riskScoreRaw = Number(parsed.risk_score);
  const riskScore = Number.isFinite(riskScoreRaw)
    ? Math.max(0, Math.min(100, Math.round(riskScoreRaw)))
    : 50;

  return {
    summary: parsed.summary || 'No summary available.',
    risks: Array.isArray(parsed.risks) ? parsed.risks.filter(Boolean) : [],
    risk_score: riskScore,
    recommendation: normalizeRecommendation(parsed.recommendation, riskScore),
    questions: Array.isArray(parsed.questions) ? parsed.questions.filter(Boolean) : []
  };
}

module.exports = {
  analyzeAgreement,
  buildPrompt,
  extractJson,
  normalizeRecommendation
};
