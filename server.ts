import express from 'express';
import { createServer as createViteServer } from 'vite';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const PORT = 3000;

export const DEFAULT_FOLDER_ID = '1emcfwSGmQWDVJN_BuZQu1RdTPCuxPbyk';

// In-memory cache for folder items with TTL
interface CacheEntry {
  timestamp: number;
  files: any[];
}

const folderCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 1000; // 60 seconds automatic background freshness

function fetchDriveFolderHTML(target: string): Promise<string> {
  const url = target.startsWith('http')
    ? target
    : `https://drive.google.com/drive/folders/${target}`;

  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve(data));
      }
    );
    req.on('error', reject);
    req.setTimeout(12000, () => {
      req.destroy(new Error('Request timed out'));
    });
  });
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function parseDriveHTML(html: string) {
  const map = new Map<string, any>();

  // 1. Parse JSON data payload in script tags
  const unescaped = html
    .replace(/\\x22/g, '"')
    .replace(/\\x5b/g, '[')
    .replace(/\\x5d/g, ']')
    .replace(/\\x2f/g, '/');
  const payloadRe =
    /"([a-zA-Z0-9_-]{25,40})",\["[a-zA-Z0-9_-]+"\],"([^"]+)","([^"]+)"/g;
  let pm;
  while ((pm = payloadRe.exec(unescaped)) !== null) {
    const id = pm[1];
    let name = decodeHtmlEntities(pm[2])
      .replace(/\\u0026/g, '&')
      .replace(/\\u0027/g, "'")
      .trim();
    const mime = pm[3];
    const isFolder = mime.includes('folder');
    map.set(id, { id, name, isFolder });
  }

  // 2. Parse DOM aria-labels and ssk clean IDs
  const domRe =
    /aria-label="([^"]+)".*?ssk=[\x27"][0-9]+:[a-zA-Z0-9_-]+:([a-zA-Z0-9_-]+)-(\d+)-(\d+)[\x27"]/g;
  let match;
  while ((match = domRe.exec(html)) !== null) {
    const rawLabel = decodeHtmlEntities(match[1]);
    const cleanId = match[2];

    if (!map.has(cleanId)) {
      map.set(cleanId, { id: cleanId });
    }
    const item = map.get(cleanId);

    if (
      rawLabel.includes('Shared folder') ||
      rawLabel.includes('Google Drive Folder')
    ) {
      item.isFolder = true;
      if (!item.name) {
        item.name = rawLabel
          .replace(/\s*(Shared folder|Google Drive Folder)\s*$/gi, '')
          .trim();
      }
    } else if (rawLabel.includes('PDF Shared') || rawLabel.includes('PDF')) {
      item.isFolder = false;
      if (!item.name) {
        item.name = rawLabel.replace(/\s*(PDF Shared|PDF)\s*$/gi, '').trim();
      }
    } else if (rawLabel.startsWith('Size:')) {
      item.size = rawLabel.replace(/^Size:\s*/, '').split('\n')[0].trim();
    } else if (rawLabel.startsWith('Modified')) {
      item.modified = rawLabel.replace(/^Modified\s*/, '').trim();
    }
  }

  return Array.from(map.values()).filter((i) => i.name);
}

// Clean and prioritize real files over AppleDouble metadata (.DS_Store, ._*)
function sanitizeFiles(files: any[]) {
  // Set of real file names without ._ prefix (lowercase)
  const realNames = new Set(
    files
      .filter((f) => !f.name.startsWith('._') && f.name !== '.DS_Store')
      .map((f) => f.name.toLowerCase().trim())
  );

  return files.filter((f) => {
    const rawName = f.name.trim();
    if (
      rawName === '.DS_Store' ||
      rawName === 'Thumbs.db' ||
      rawName === 'desktop.ini' ||
      rawName === '__MACOSX'
    ) {
      return false;
    }
    // AppleDouble resource fork file
    if (rawName.startsWith('._')) {
      const stripped = rawName.replace(/^\._/, '').toLowerCase();
      // If the real file exists in the folder, drop the duplicate metadata fork
      if (realNames.has(stripped)) {
        return false;
      }
    }
    return true;
  });
}

// Multi-pass fetcher: queries default (name asc), name desc, and modified desc
// in parallel to guarantee all items are collected beyond Google Drive's 50-file limit
async function fetchFolderFilesFromDrive(folderId: string): Promise<any[]> {
  const urls = [
    `https://drive.google.com/drive/folders/${folderId}`,
    `https://drive.google.com/drive/folders/${folderId}?sort=13&direction=d`,
    `https://drive.google.com/drive/folders/${folderId}?sort=14&direction=d`,
  ];

  const htmlResults = await Promise.allSettled(
    urls.map((url) => fetchDriveFolderHTML(url))
  );

  const map = new Map<string, any>();
  for (const res of htmlResults) {
    if (res.status === 'fulfilled' && res.value) {
      const items = parseDriveHTML(res.value);
      for (const item of items) {
        if (!map.has(item.id)) {
          map.set(item.id, item);
        } else {
          const existing = map.get(item.id);
          if (!existing.size && item.size) existing.size = item.size;
          if (!existing.modified && item.modified) existing.modified = item.modified;
        }
      }
    }
  }

  const allItems = Array.from(map.values()).filter((i) => i.name);
  return sanitizeFiles(allItems);
}

// Background indexing helper
async function warmFolder(folderId: string) {
  const cached = folderCache.get(folderId);
  const now = Date.now();
  if (cached && now - cached.timestamp < CACHE_TTL_MS) return;

  try {
    const files = await fetchFolderFilesFromDrive(folderId);
    folderCache.set(folderId, { timestamp: now, files });
  } catch (err) {
    console.warn('Warming folder failed for', folderId, err);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use('/fonts', express.static(path.resolve(__dirname, 'public/fonts')));

  // API Routes
  app.get('/api/drive/folder/:folderId', async (req, res) => {
    const { folderId } = req.params;
    const isRefresh = req.query.refresh === 'true' || req.query.force === 'true';

    try {
      const cached = folderCache.get(folderId);
      const now = Date.now();

      // Return cached version if fresh and not explicitly forced
      if (!isRefresh && cached && now - cached.timestamp < CACHE_TTL_MS) {
        return res.json({
          files: cached.files,
          cached: true,
          ageMs: now - cached.timestamp,
        });
      }

      const files = await fetchFolderFilesFromDrive(folderId);
      folderCache.set(folderId, { timestamp: now, files });

      // Prewarm subfolders in background for blazing fast search
      const subfolders = files.filter((f) => f.isFolder).slice(0, 10);
      subfolders.forEach((sub) => warmFolder(sub.id));

      res.json({ files, cached: false });
    } catch (err: any) {
      console.error('Failed to fetch folder items:', err);
      const cached = folderCache.get(folderId);
      if (cached) {
        return res.json({ files: cached.files, stale: true });
      }
      res.status(500).json({ error: err.message || 'Could not fetch folder' });
    }
  });

  // Global search across cached library
  app.get('/api/drive/search', async (req, res) => {
    const q = ((req.query.q as string) || '').toLowerCase().trim();
    if (!q) {
      return res.json({ results: [] });
    }

    const matches: any[] = [];
    const seen = new Set<string>();

    for (const [folderId, entry] of folderCache.entries()) {
      for (const file of entry.files) {
        if (
          file.name &&
          file.name.toLowerCase().includes(q) &&
          !seen.has(file.id)
        ) {
          seen.add(file.id);
          matches.push({
            ...file,
            folderId,
          });
        }
      }
    }

    res.json({ results: matches });
  });

  // Warm primary folder on startup
  warmFolder(DEFAULT_FOLDER_ID);

  if (!isProduction) {
    // Mount Vite middleware in development
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
