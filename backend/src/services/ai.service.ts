import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env';
import { categories, priorities, type Category } from '../models/Ticket';

const triageSchema = z.object({
  category: z.enum(categories),
  priority: z.enum(priorities),
  summary: z.string().min(5).max(500),
});

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

export type TriageResult = z.infer<typeof triageSchema>;

export async function triageTicket(input: { subject: string; description: string; customerCategory?: Category }): Promise<TriageResult> {
  const prompt = `You are the AI triage engine for a professional customer support platform.

Classify the support ticket using only these allowed categories: ${categories.join(', ')}.
Allowed priorities: ${priorities.join(', ')}.
Use High only for clear financial loss, security/account compromise, account access failure, major outage, critical delivery failure, or another genuinely time-sensitive customer-impact issue. Use Medium for ordinary issues needing agent attention. Use Low for minor questions or low-impact requests. Do not invent facts. Keep the summary concise and factual.

Customer-provided category: ${input.customerCategory ?? 'none'}

Subject:
${input.subject}

Description:
${input.description}`;

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: 0.1,
      maxOutputTokens: 300,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'object',
        properties: {
          category: { type: 'string', enum: [...categories] },
          priority: { type: 'string', enum: [...priorities] },
          summary: { type: 'string', description: 'Concise factual summary of the customer issue.' },
        },
        required: ['category', 'priority', 'summary'],
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) throw new Error('AI returned an empty response');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('AI returned invalid JSON');
  }
  return triageSchema.parse(parsed);
}