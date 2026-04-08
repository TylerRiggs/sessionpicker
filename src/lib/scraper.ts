import { chromium } from 'playwright';

export interface Session {
  id: string;
  title: string;
  description: string;
  track: string;
  sessionType: string;
  level: string;
  tags: string[];
  speakers: string[];
  time?: string;
  room?: string;
}

export async function scrapeAdobeSummitSessions(): Promise<Session[]> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(
      'https://reg.adobe.com/flow/adobe/as26/sessions/page/catalog?tab.allsessions=1643149273691001NFtR',
      { waitUntil: 'networkidle', timeout: 60000 }
    );

    // Wait for session cards to appear
    await page.waitForSelector('[class*="session"], [class*="Session"], .session-card, [data-session]', {
      timeout: 30000,
    }).catch(() => {
      // Selector may not match — we'll try a broader scrape
    });

    // Give JS time to fully render
    await page.waitForTimeout(3000);

    // Try to load all sessions by scrolling / clicking "load more"
    let previousHeight = 0;
    for (let i = 0; i < 20; i++) {
      const currentHeight = await page.evaluate(() => document.body.scrollHeight);
      if (currentHeight === previousHeight) break;
      previousHeight = currentHeight;
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1500);

      // Click any "Load More" / "Show More" button
      const loadMore = await page.$('button:has-text("Load more"), button:has-text("Show more"), [class*="load-more"]');
      if (loadMore) {
        await loadMore.click();
        await page.waitForTimeout(2000);
      }
    }

    // Extract session data
    const sessions = await page.evaluate(() => {
      const results: any[] = [];

      // Try multiple selector strategies
      const cardSelectors = [
        '[class*="session-card"]',
        '[class*="SessionCard"]',
        '[class*="session-item"]',
        '[class*="sessionItem"]',
        '[class*="catalog-item"]',
        '[data-id]',
        'article',
      ];

      let cards: Element[] = [];
      for (const sel of cardSelectors) {
        const found = Array.from(document.querySelectorAll(sel));
        if (found.length > 5) {
          cards = found;
          break;
        }
      }

      cards.forEach((card, i) => {
        const getText = (sel: string) =>
          card.querySelector(sel)?.textContent?.trim() || '';

        const getAll = (sel: string) =>
          Array.from(card.querySelectorAll(sel)).map((el) => el.textContent?.trim() || '');

        // Try to extract title
        const title =
          getText('h1') ||
          getText('h2') ||
          getText('h3') ||
          getText('[class*="title"]') ||
          getText('[class*="Title"]') ||
          getText('[class*="name"]');

        if (!title) return;

        const description =
          getText('[class*="description"]') ||
          getText('[class*="Description"]') ||
          getText('p') ||
          '';

        const track =
          getText('[class*="track"]') ||
          getText('[class*="Track"]') ||
          getText('[class*="category"]') ||
          '';

        const sessionType =
          getText('[class*="type"]') ||
          getText('[class*="Type"]') ||
          getText('[class*="format"]') ||
          '';

        const level =
          getText('[class*="level"]') ||
          getText('[class*="Level"]') ||
          '';

        const tags = getAll('[class*="tag"]').filter(Boolean);
        const speakers = getAll('[class*="speaker"]').filter(Boolean);

        const id =
          card.getAttribute('data-id') ||
          card.getAttribute('id') ||
          `session-${i}`;

        results.push({ id, title, description, track, sessionType, level, tags, speakers });
      });

      return results;
    });

    await browser.close();
    return sessions;
  } catch (err) {
    await browser.close();
    throw err;
  }
}
