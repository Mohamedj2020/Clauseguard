const test = require('node:test');
const assert = require('node:assert/strict');

const { extractJson, normalizeRecommendation, buildPrompt } = require('../src/analyzer');

test('extractJson parses direct JSON payload', () => {
  const output = extractJson('{"summary":"ok","risks":[],"risk_score":22,"recommendation":"Safe","questions":[]}');
  assert.equal(output.risk_score, 22);
});

test('extractJson parses fenced JSON payload', () => {
  const output = extractJson('```json\n{"summary":"ok","risks":[],"risk_score":77,"recommendation":"High Risk","questions":[]}\n```');
  assert.equal(output.recommendation, 'High Risk');
});

test('normalizeRecommendation falls back based on score', () => {
  assert.equal(normalizeRecommendation('', 10), 'Safe');
  assert.equal(normalizeRecommendation(null, 55), 'Caution');
  assert.equal(normalizeRecommendation(undefined, 99), 'High Risk');
});

test('buildPrompt includes required structured JSON schema text', () => {
  const prompt = buildPrompt({
    agreementText: 'sample contract text',
    inputLanguage: 'English',
    outputLanguage: 'Spanish',
    industry: 'music',
    explainLike18: true
  });

  assert.match(prompt, /Return ONLY valid JSON/);
  assert.match(prompt, /"risk_score": 75/);
  assert.match(prompt, /Industry context: music/);
  assert.match(prompt, /Explain like user is 18 years old: true/);
});
