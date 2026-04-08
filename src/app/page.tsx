'use client';

import { useState, useEffect } from 'react';
import type { SessionRecommendation } from './api/recommend/route';

const COMMON_ADOBE_PRODUCTS = [
  'Adobe Analytics',
  'Adobe Commerce',
  'Adobe Customer Journey Analytics',
  'Adobe Customer Journey Analytics B2B Edition',
  'Adobe Experience Cloud',
  'Adobe Experience Manager',
  'Adobe Experience Manager Assets',
  'Adobe Experience Manager Forms',
  'Adobe Experience Manager Sites',
  'Adobe Experience Platform',
  'Adobe Experience Platform Agent Orchestrator',
  'Adobe Journey Optimizer B2B Edition',
  'Adobe LLM Optimizer',
  'Adobe Marketo Engage',
  'Adobe Real-Time CDP',
  'Adobe Real-Time CDP B2B Edition',
  'Adobe Target',
  'Adobe Workfront',
];

const COMMON_PERSONAS = [
  'Executive',
  'CMO / VP Marketing',
  'Brand Marketer',
  'Digital Marketer',
  'Demand Generation Marketer',
  'Campaign Marketer',
  'Content Marketer',
  'Content Manager',
  'Operations Marketer',
  'Martech Professional',
  'IT',
  'Developer',
  'Business Analyst',
  'Analyst',
  'Commerce Professional',
  'Product Marketer',
  'Project Manager',
  'Creative Project Manager',
  'Channel Marketer',
  'Advertising Marketer',
];

function MultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder,
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (val: string[]) => void;
  placeholder?: string;
}) {
  const toggle = (opt: string) => {
    onChange(selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt]);
  };

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
      {placeholder && selected.length === 0 && (
        <p className="text-xs text-gray-400 mb-2">{placeholder}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
              selected.includes(opt)
                ? 'bg-[#eb1000] text-white border-[#eb1000]'
                : 'bg-white text-gray-600 border-gray-300 hover:border-[#eb1000] hover:text-[#eb1000]'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    high: 'bg-red-100 text-red-700 border border-red-200',
    medium: 'bg-amber-100 text-amber-700 border border-amber-200',
    low: 'bg-gray-100 text-gray-600 border border-gray-200',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${styles[priority] || styles.low}`}>
      {priority}
    </span>
  );
}

function SessionCard({ rec, rank }: { rec: SessionRecommendation; rank: number }) {
  const [expanded, setExpanded] = useState(false);
  const s = rec.session;
  const time = s.times[0];

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 text-gray-500 text-sm font-bold flex items-center justify-center">
              {rank}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs font-mono font-bold text-gray-400 uppercase">{s.code}</span>
                <PriorityBadge priority={rec.priority} />
                {s.track && (
                  <span className="px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700 font-medium">
                    {s.track}
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-gray-900 text-base leading-snug">{s.title}</h3>
            </div>
          </div>
          <span className="flex-shrink-0 w-10 h-10 rounded-full bg-[#eb1000]/10 text-[#eb1000] text-sm font-bold flex items-center justify-center">
            {rec.score}
          </span>
        </div>

        {/* Rationale */}
        <div className="mt-3 ml-11 p-3 bg-amber-50 rounded-lg border border-amber-100">
          <p className="text-sm text-amber-900 leading-relaxed">{rec.rationale}</p>
        </div>

        {/* Tags row */}
        <div className="mt-3 ml-11 flex flex-wrap gap-1.5">
          {s.product.slice(0, 4).map((p) => (
            <span key={p} className="px-2 py-0.5 rounded text-xs bg-purple-50 text-purple-700 font-medium">
              {p}
            </span>
          ))}
          {s.audience.slice(0, 2).map((a) => (
            <span key={a} className="px-2 py-0.5 rounded text-xs bg-green-50 text-green-700 font-medium">
              {a}
            </span>
          ))}
          {s.technicalLevel && (
            <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600 font-medium">
              {s.technicalLevel}
            </span>
          )}
        </div>

        {/* Time & room */}
        {time && (
          <div className="mt-2 ml-11 text-xs text-gray-500">
            {time.dateFormatted} · {time.startTimeFormatted}–{time.endTimeFormatted}
            {time.room && ` · ${time.room}`}
          </div>
        )}

        {/* Expand/collapse */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 ml-11 text-xs text-[#eb1000] font-medium hover:underline"
        >
          {expanded ? 'Hide details' : 'Show details'}
        </button>

        {expanded && (
          <div className="mt-3 ml-11 space-y-3">
            {s.abstract && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Abstract</p>
                <p className="text-sm text-gray-700 leading-relaxed">{s.abstract}</p>
              </div>
            )}
            {s.speakers.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Speakers</p>
                {s.speakers.map((sp, i) => (
                  <p key={i} className="text-sm text-gray-700">
                    {sp.name}
                    {sp.title && ` — ${sp.title}`}
                    {sp.company && `, ${sp.company}`}
                  </p>
                ))}
              </div>
            )}
            {rec.relevantTo.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Relevant to</p>
                <div className="flex flex-wrap gap-1.5">
                  {rec.relevantTo.map((r, i) => (
                    <span key={i} className="px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700">
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [currentProducts, setCurrentProducts] = useState<string[]>([]);
  const [targetProducts, setTargetProducts] = useState<string[]>([]);
  const [personas, setPersonas] = useState<string[]>([]);
  const [goals, setGoals] = useState('');
  const [maxResults, setMaxResults] = useState(15);

  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<SessionRecommendation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);

  const [emailLoading, setEmailLoading] = useState(false);
  const [emailCopy, setEmailCopy] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  // Pre-fetch sessions on mount to warm the cache
  useEffect(() => {
    fetch('/api/sessions')
      .then((r) => r.json())
      .then(() => setSessionsLoaded(true))
      .catch(() => setSessionsLoaded(true));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName.trim()) return;

    setLoading(true);
    setError(null);
    setRecommendations(null);

    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ companyName, industry, currentProducts, targetProducts, personas, goals, maxResults }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Recommendation failed');
      setRecommendations(data.recommendations);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateEmail() {
    if (!recommendations) return;
    setEmailLoading(true);
    setEmailCopy(null);
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ companyName, industry, personas, goals, recommendations }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Email generation failed');
      setEmailCopy(data.email);
    } catch (err: unknown) {
      setEmailCopy(`Error: ${err instanceof Error ? err.message : 'Something went wrong'}`);
    } finally {
      setEmailLoading(false);
    }
  }

  function handleCopyEmail() {
    if (!emailCopy) return;
    navigator.clipboard.writeText(emailCopy);
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2000);
  }

  const priorityCounts = recommendations
    ? {
        high: recommendations.filter((r) => r.priority === 'high').length,
        medium: recommendations.filter((r) => r.priority === 'medium').length,
        low: recommendations.filter((r) => r.priority === 'low').length,
      }
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4">
          <div className="w-8 h-8 rounded bg-[#eb1000] flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 32 32" fill="white">
              <path d="M19.2 2L32 30h-9.6l-3.2-8H12.8L9.6 30H0L12.8 2h6.4zM16 8.4L13.4 16h5.2L16 8.4z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900 leading-none">Summit Session Picker</h1>
            <p className="text-xs text-gray-500">Adobe Summit 2026 · AI-Powered Recommendations</p>
          </div>
          <span
            className={`ml-auto text-xs font-medium px-2.5 py-1 rounded-full border ${
              sessionsLoaded
                ? 'text-green-600 bg-green-50 border-green-200'
                : 'text-gray-400 bg-gray-50 border-gray-200'
            }`}
          >
            {sessionsLoaded ? 'Sessions ready' : 'Loading sessions...'}
          </span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-8 items-start">
        {/* Form */}
        <aside className="sticky top-6">
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-6">
            <div>
              <h2 className="text-base font-bold text-gray-900">Account Details</h2>
              <p className="text-xs text-gray-500 mt-0.5">Fill in what you know about the prospect or customer.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Corp"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#eb1000]/30 focus:border-[#eb1000]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Industry</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Financial Services, Retail, Healthcare"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#eb1000]/30 focus:border-[#eb1000]"
              />
            </div>

            <MultiSelect
              label="Current Adobe Products"
              options={COMMON_ADOBE_PRODUCTS}
              selected={currentProducts}
              onChange={setCurrentProducts}
              placeholder="Select the products they already own"
            />

            <MultiSelect
              label="Products We're Trying to Sell"
              options={COMMON_ADOBE_PRODUCTS}
              selected={targetProducts}
              onChange={setTargetProducts}
              placeholder="Select products you want to create pipeline for"
            />

            <MultiSelect
              label="Attendee Personas / Roles"
              options={COMMON_PERSONAS}
              selected={personas}
              onChange={setPersonas}
              placeholder="Who is attending from their team?"
            />

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Account Goals / Notes
              </label>
              <textarea
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                rows={3}
                placeholder="e.g. Evaluating AEP, want to consolidate data stack, focused on personalization at scale..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#eb1000]/30 focus:border-[#eb1000] resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Number of Recommendations: <span className="text-[#eb1000] font-bold">{maxResults}</span>
              </label>
              <input
                type="range"
                min={5}
                max={25}
                step={5}
                value={maxResults}
                onChange={(e) => setMaxResults(Number(e.target.value))}
                className="w-full accent-[#eb1000]"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-0.5">
                <span>5</span><span>10</span><span>15</span><span>20</span><span>25</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !companyName.trim()}
              className="w-full py-3 rounded-lg font-semibold text-sm text-white bg-[#eb1000] hover:bg-[#c40d00] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Analyzing sessions...
                </>
              ) : (
                'Get Recommendations'
              )}
            </button>
          </form>
        </aside>

        {/* Results */}
        <main>
          {!recommendations && !loading && !error && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-[#eb1000]/10 flex items-center justify-center mb-4">
                <svg width="28" height="28" viewBox="0 0 32 32" fill="#eb1000">
                  <path d="M19.2 2L32 30h-9.6l-3.2-8H12.8L9.6 30H0L12.8 2h6.4zM16 8.4L13.4 16h5.2L16 8.4z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Ready to build your agenda</h2>
              <p className="text-gray-500 max-w-sm text-sm leading-relaxed">
                Fill in the account details on the left and click{' '}
                <strong className="text-gray-700">Get Recommendations</strong> to get a personalized list of Adobe
                Summit 2026 sessions.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <svg className="animate-spin w-8 h-8 text-[#eb1000] mb-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-gray-600 font-medium">Analyzing {325}+ sessions with AI...</p>
              <p className="text-gray-400 text-sm mt-1">This usually takes 15–30 seconds</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-700">
              <strong>Error:</strong> {error}
            </div>
          )}

          {recommendations && !loading && (
            <div className="space-y-4">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {recommendations.length} Sessions for {companyName}
                  </h2>
                  <p className="text-sm text-gray-500">Ranked by relevance to your account goals</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {priorityCounts && (
                    <>
                      {priorityCounts.high > 0 && (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                          {priorityCounts.high} High Priority
                        </span>
                      )}
                      {priorityCounts.medium > 0 && (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                          {priorityCounts.medium} Medium
                        </span>
                      )}
                      {priorityCounts.low > 0 && (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                          {priorityCounts.low} Low
                        </span>
                      )}
                    </>
                  )}
                  <button
                    onClick={handleGenerateEmail}
                    disabled={emailLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {emailLoading ? (
                      <>
                        <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Drafting...
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        Generate Email Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Email copy panel */}
              {emailCopy && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
                    <p className="text-sm font-semibold text-gray-700">Email Draft</p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyEmail}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
                      >
                        {emailCopied ? (
                          <>
                            <svg className="w-3.5 h-3.5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <span className="text-green-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Copy to clipboard
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setEmailCopy(null)}
                        className="text-gray-400 hover:text-gray-600 p-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <pre className="p-5 text-sm text-gray-800 whitespace-pre-wrap font-sans leading-relaxed">{emailCopy}</pre>
                </div>
              )}

              {recommendations.map((rec, i) => (
                <SessionCard key={rec.session.sessionID} rec={rec} rank={i + 1} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
