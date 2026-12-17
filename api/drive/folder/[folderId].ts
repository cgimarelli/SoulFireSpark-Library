import { getFolderContents } from '../../_lib/drive.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let folderId =
    typeof req.query?.folderId === 'string' ? req.query.folderId : '';
  let isRefresh =
    req.query?.refresh === 'true' || req.query?.force === 'true';

  if (req.url) {
    try {
      const parsedUrl = new URL(req.url, 'http://localhost');
      if (!folderId) {
        const parts = parsedUrl.pathname.split('/').filter(Boolean);
        folderId = parts[parts.length - 1] || '';
      }
      if (!isRefresh) {
        isRefresh =
          parsedUrl.searchParams.get('refresh') === 'true' ||
          parsedUrl.searchParams.get('force') === 'true';
      }
    } catch {
      // Ignore malformed URL fallback
    }
  }

  if (!folderId) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Missing folderId parameter' }));
    return;
  }

  try {
    const result = await getFolderContents(folderId, isRefresh);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(result));
  } catch (err: any) {
    console.error('Failed to fetch folder items:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err?.message || 'Could not fetch folder',
      })
    );
  }
}
