import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getAllSessions, Session } from '@/lib/sessions';

export interface RecommendRequest {
  companyName: string;
  industry: string;
  currentProducts: string[];
  targetProducts: string[];
  personas: string[];
  goals: string;
  maxResults?: number;
}

export interface SessionRecommendation {
  session: Session;
  score: number;
  rationale: string;
  relevantTo: string[];
  priority: 'high' | 'medium' | 'low';
}

function buildSessionSummary(s: Session): string {
  const time = s.times[0]
    ? `${s.times[0].dateFormatted}, ${s.times[0].startTimeFormatted}–${s.times[0].endTimeFormatted} | ${s.times[0].room}`
    : 'Time TBD';
  const speakers = s.speakers.map((sp) => `${sp.name} (${sp.title}, ${sp.company})`).join(', ');
  const tags = [
    s.track && `Track: ${s.track}`,
    s.product.length && `Products: ${s.product.join(', ')}`,
    s.audience.length && `Audience: ${s.audience.join(', ')}`,
    s.technicalLevel && `Level: ${s.technicalLevel}`,
    s.contentCategory && `Category: ${s.contentCategory}`,
    s.industry.length && `Industry: ${s.industry.join(', ')}`,
  ]
    .filter(Boolean)
    .join(' | ');

  return `[${s.code}] ${s.title}
${time}
${tags}
Speakers: ${speakers || 'TBD'}
Abstract: ${s.abstract.substring(0, 300)}${s.abstract.length > 300 ? '...' : ''}`;
}

export async function POST(req: NextRequest) {
  const body: RecommendRequest = await req.json();
  const { companyName, industry, currentProducts, targetProducts, personas, goals, maxResults = 15 } = body;

  if (!companyName || !personas?.length) {
    return NextResponse.json({ error: 'companyName and personas are required' }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 500 });
  }

  const sessions = await getAllSessions();

  // Pre-filter: keep sessions relevant to target/current products or track, to keep context reasonable
  const productKeywords = [...currentProducts, ...targetProducts].map((p) => p.toLowerCase());

  const relevant = sessions.filter((s) => {
    if (!productKeywords.length) return true;
    const text = `${s.title} ${s.abstract} ${s.product.join(' ')} ${s.track}`.toLowerCase();
    return productKeywords.some((kw) => text.includes(kw.toLowerCase()));
  });

  // If < 30 relevant, fall back to all sessions
  const pool = relevant.length >= 20 ? relevant : sessions;

  // Limit to 400 sessions max for context
  const sessionPool = pool.slice(0, 400);

  const sessionsText = sessionPool.map(buildSessionSummary).join('\n\n---\n\n');

  const prompt = `You are an expert Adobe solution sales consultant helping recommend the best Adobe Summit 2026 sessions for a specific customer account.

## Customer Context
- **Company:** ${companyName}
- **Industry:** ${industry || 'Not specified'}
- **Current Adobe Products:** ${currentProducts.length ? currentProducts.join(', ') : 'Unknown'}
- **Products We Are Trying to Sell:** ${targetProducts.length ? targetProducts.join(', ') : 'Not specified'}
- **Attendee Personas/Roles:** ${personas.join(', ')}
- **Account Goals / Notes:** ${goals || 'None provided'}

## Instructions
Review the sessions below and recommend the top ${maxResults} most valuable sessions for this account. For each recommendation:

1. Consider relevance to their current products (to deepen adoption), target products (to create interest/pipeline), attendee personas, and business goals.
2. Prioritize sessions that: create urgency for products we're selling, showcase customer success stories, provide hands-on value for their technical staff, and align with their industry.
3. Assign a priority: **high** (must-see, directly addresses a key objective), **medium** (strong value, good fit), or **low** (nice to have).

Return your response as a JSON array with this exact structure:
[
  {
    "sessionCode": "S101",
    "score": 95,
    "priority": "high",
    "rationale": "2-3 sentence explanation tailored to this specific customer",
    "relevantTo": ["persona or goal this is relevant to"]
  }
]

Return ONLY the JSON array, no other text.

## Available Sessions (${sessionPool.length} sessions)

${sessionsText}`;

  const client = new Anthropic({ apiKey });

  const message = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  });

  const responseText = message.content[0].type === 'text' ? message.content[0].text : '';

  // Parse JSON from response
  let recommendations: any[] = [];
  try {
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      recommendations = JSON.parse(jsonMatch[0]);
    }
  } catch {
    return NextResponse.json({ error: 'Failed to parse AI recommendations', raw: responseText }, { status: 500 });
  }

  // Map back to full session objects
  const sessionMap = new Map(sessions.map((s) => [s.code.toLowerCase(), s]));
  const result: SessionRecommendation[] = recommendations
    .map((rec: any) => {
      const session = sessionMap.get(rec.sessionCode?.toLowerCase());
      if (!session) return null;
      return {
        session,
        score: rec.score || 0,
        rationale: rec.rationale || '',
        relevantTo: rec.relevantTo || [],
        priority: rec.priority || 'medium',
      } as SessionRecommendation;
    })
    .filter(Boolean) as SessionRecommendation[];

  return NextResponse.json({ recommendations: result, total: result.length });
}
