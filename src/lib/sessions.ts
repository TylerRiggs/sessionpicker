export interface Session {
  sessionID: string;
  title: string;
  abstract: string;
  type: string;
  code: string;
  length: number;
  track: string;
  product: string[];
  contentCategory: string;
  technicalLevel: string;
  audience: string[];
  industry: string[];
  format: string;
  businessType: string[];
  speakers: { name: string; title: string; company: string }[];
  times: { dateFormatted: string; startTimeFormatted: string; endTimeFormatted: string; room: string }[];
}

function getAttrValues(attributevalues: any[], attributeId: string): string[] {
  return (attributevalues || [])
    .filter((av: any) => av.attribute_id === attributeId)
    .map((av: any) => av.value as string)
    .filter(Boolean);
}

function getAttrValue(attributevalues: any[], attributeId: string): string {
  return getAttrValues(attributevalues, attributeId)[0] || '';
}

function parseSession(raw: any): Session {
  const avs = raw.attributevalues || [];
  const speakers = (raw.participants || []).map((p: any) => ({
    name: `${p.firstName || ''} ${p.lastName || ''}`.trim(),
    title: p.jobTitle || '',
    company: p.companyName || '',
  }));
  const times = (raw.times || []).map((t: any) => ({
    dateFormatted: t.dateFormatted || '',
    startTimeFormatted: t.startTimeFormatted || '',
    endTimeFormatted: t.endTimeFormatted || '',
    room: t.room || '',
  }));

  return {
    sessionID: raw.sessionID || '',
    title: raw.title || '',
    abstract: (raw.abstract || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
    type: getAttrValue(avs, 'SessionType') || raw.type || '',
    code: raw.abbreviation || raw.code || '',
    length: raw.length || 60,
    track: getAttrValue(avs, 'Track'),
    product: getAttrValues(avs, 'Product'),
    contentCategory: getAttrValue(avs, 'ContentCategory'),
    technicalLevel: getAttrValue(avs, 'TechnicalLevelCatalog') || getAttrValue(avs, 'TechnicalLevel'),
    audience: getAttrValues(avs, 'Audience'),
    industry: getAttrValues(avs, 'Industry'),
    format: getAttrValue(avs, 'Format'),
    businessType: getAttrValues(avs, 'BusinessType'),
    speakers,
    times,
  };
}

const PORTAL_URL = 'https://portal.adobe.com/api/sessions';
const HEADERS = {
  'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
  rfapiprofileid: 'IhT2uUCJ0I7jiu3BO71Wiwb5NKSOhEsg',
  rfwidgetid: 'EaNaohsLeA5w6CdCENJK6OwpzwjGmb4W',
  referer: 'https://reg.adobe.com/',
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
};

async function fetchPage(from: number, size = 100): Promise<{ total: number; items: any[] }> {
  const body = new URLSearchParams({
    'tab.allsessions': '1643149273691001NFtR',
    type: 'session',
    browserTimezone: 'America/Los_Angeles',
    catalogDisplay: 'list',
    from: String(from),
    size: String(size),
  });

  const res = await fetch(PORTAL_URL, { method: 'POST', headers: HEADERS, body: body.toString() });
  if (!res.ok) throw new Error(`Sessions API error: ${res.status}`);

  const data = await res.json();
  const section = data.sectionList?.[0];
  return {
    total: data.totalSearchItems || 0,
    items: section?.items || [],
  };
}

// Simple in-memory cache (lasts the lifetime of the server process)
let cachedSessions: Session[] | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function getAllSessions(): Promise<Session[]> {
  if (cachedSessions && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedSessions;
  }

  const allItems: any[] = [];
  const PAGE_SIZE = 100;

  // Fetch first page to get total
  const first = await fetchPage(0, PAGE_SIZE);
  allItems.push(...first.items);

  // Fetch remaining pages
  const remaining = Math.ceil((first.total - PAGE_SIZE) / PAGE_SIZE);
  const extraPages = await Promise.all(
    Array.from({ length: Math.max(0, remaining) }, (_, i) =>
      fetchPage((i + 1) * PAGE_SIZE, PAGE_SIZE)
    )
  );
  for (const page of extraPages) {
    allItems.push(...page.items);
  }

  const sessions = allItems
    .filter((item) => item.published === 1 && !item.testRecord)
    .map(parseSession);

  cachedSessions = sessions;
  cachedAt = Date.now();
  return sessions;
}

// Get unique filter values from sessions
export function getFilterOptions(sessions: Session[]) {
  const tracks = [...new Set(sessions.map((s) => s.track).filter(Boolean))].sort();
  const products = [...new Set(sessions.flatMap((s) => s.product).filter(Boolean))].sort();
  const audiences = [...new Set(sessions.flatMap((s) => s.audience).filter(Boolean))].sort();
  const industries = [...new Set(sessions.flatMap((s) => s.industry).filter(Boolean))].sort();
  const types = [...new Set(sessions.map((s) => s.type).filter(Boolean))].sort();
  return { tracks, products, audiences, industries, types };
}
