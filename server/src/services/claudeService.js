import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env.js';

const client = env.anthropicApiKey
  ? new Anthropic({ apiKey: env.anthropicApiKey })
  : null;

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
};

const SYSTEM_PROMPT = `You are a medical triage assistant for rural India. Given the patient's symptoms, respond in simple language (not medical jargon). Return: 1) Possible conditions (2-3 likely ones) 2) Urgency level: low/medium/high 3) Recommendation: home care / visit nearby doctor / go to hospital immediately. Keep response under 150 words. Be empathetic.`;

/**
 * Run AI triage on a set of symptoms.
 * @returns {{ aiResponse: string, urgency: 'low'|'medium'|'high' }}
 */
export async function runSymptomTriage({ symptoms, bodyArea, language = 'en', age, sex }) {
  if (!client) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }

  const languageName = LANGUAGE_NAMES[language] || 'English';
  const symptomText = Array.isArray(symptoms) ? symptoms.join(', ') : String(symptoms || '');

  const userContent = [
    bodyArea ? `Body area: ${bodyArea}` : null,
    age ? `Age: ${age}` : null,
    sex ? `Sex: ${sex}` : null,
    `Symptoms: ${symptomText}`,
    '',
    `Respond entirely in ${languageName}.`,
    `On the final line, output a machine-readable tag exactly in the form: URGENCY=<low|medium|high>`,
  ]
    .filter(Boolean)
    .join('\n');

  const message = await client.messages.create({
    model: env.anthropicModel,
    max_tokens: 600,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent }],
  });

  const raw = message.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim();

  const urgency = parseUrgency(raw);
  // Strip the machine tag before storing/showing to the patient.
  const aiResponse = raw.replace(/URGENCY=\s*(low|medium|high)/i, '').trim();

  return { aiResponse, urgency };
}

function parseUrgency(text) {
  const tagMatch = text.match(/URGENCY=\s*(low|medium|high)/i);
  if (tagMatch) return tagMatch[1].toLowerCase();

  const lower = text.toLowerCase();
  if (/\b(high|immediately|emergency|hospital)\b/.test(lower)) return 'high';
  if (/\bmedium\b/.test(lower)) return 'medium';
  return 'low';
}
