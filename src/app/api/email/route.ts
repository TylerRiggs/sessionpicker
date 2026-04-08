import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { SessionRecommendation } from '../recommend/route';

interface EmailRequest {
  companyName: string;
  industry: string;
  personas: string[];
  goals: string;
  recommendations: SessionRecommendation[];
}

export async function POST(req: NextRequest) {
  const body: EmailRequest = await req.json();
  const { companyName, industry, personas, goals, recommendations } = body;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 500 });
  }

  const sessionList = recommendations
    .map((rec) => {
      const s = rec.session;
      const time = s.times[0];
      const when = time ? `${time.dateFormatted}, ${time.startTimeFormatted}–${time.endTimeFormatted}` : 'Time TBD';
      return `- [${s.code}] ${s.title} (${when})\n  ${rec.rationale}`;
    })
    .join('\n\n');

  const prompt = `You are a sales rep at Adobe writing a personalized email to a contact at ${companyName}${industry ? ` (${industry})` : ''}.

The attendees from their team are: ${personas.length ? personas.join(', ') : 'not specified'}.
${goals ? `Account context: ${goals}` : ''}

Write a warm, concise, professional email that:
1. Opens with a brief friendly line (1–2 sentences) about making the most of Adobe Summit
2. Lists each recommended session with:
   - Session name and code (bolded if using markdown, otherwise just the name)
   - Date and time
   - One sentence on what the session covers
   - One sentence on why it's specifically relevant to them
3. Closes with a short call to action to connect at the event or follow up after

Keep the tone conversational and helpful — not salesy. The email should feel like it came from someone who genuinely knows their business.

Do NOT use markdown formatting (no **bold**, no #, no bullet dashes with asterisks). Use plain text suitable for pasting directly into an email client. Use a dash "-" for list items.

Here are the sessions to include:

${sessionList}`;

  const client = new Anthropic({ apiKey });
  const message = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 2048,
    messages: [{ role: 'user', content: prompt }],
  });

  const email = message.content[0].type === 'text' ? message.content[0].text : '';
  return NextResponse.json({ email });
}
