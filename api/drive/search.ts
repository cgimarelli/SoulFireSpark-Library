import { searchLibrary } from '../_lib/drive.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let q = typeof req.query?.q === 'string' ? req.query.q : '';
  if (!q && req.url) {
    try {
      const parsedUrl = new URL(req.url, 'http://localhost');
      q = parsedUrl.searchParams.get('q') || '';
    } catch {
      // Ignore malformed URL fallback
    }
  }

  if (!q.trim()) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ results: [] }));
    return;
  }

  try {
    const results = await searchLibrary(q);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ results }));
  } catch (err: any) {
    console.error('Search error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err?.message || 'Search failed',
      })
    );
  }
}
