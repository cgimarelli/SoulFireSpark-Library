import https from 'https';

export const DEFAULT_FOLDER_ID = '1emcfwSGmQWDVJN_BuZQu1RdTPCuxPbyk';

export interface DriveItem {
  id: string;
  name: string;
  isFolder?: boolean;
  size?: string;
  modified?: string;
}

interface CacheEntry {
  timestamp: number;
  files: DriveItem[];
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
    req.setTimeout(10000, () => {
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

export function parseDriveHTML(html: string): DriveItem[] {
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
    const name = decodeHtmlEntities(pm[2])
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
export function sanitizeFiles(files: DriveItem[]): DriveItem[] {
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
    if (rawName.startsWith('._')) {
      const stripped = rawName.replace(/^\._/, '').toLowerCase();
      if (realNames.has(stripped)) {
        return false;
      }
    }
    return true;
  });
}

// Multi-pass fetcher: queries default (name asc), name desc, and modified desc
// in parallel to collect items beyond Google Drive's 50-file initial slice
export async function fetchFolderFilesFromDrive(
  folderId: string
): Promise<DriveItem[]> {
  const urls = [
    `https://drive.google.com/drive/folders/${folderId}`,
    `https://drive.google.com/drive/folders/${folderId}?sort=13&direction=d`,
    `https://drive.google.com/drive/folders/${folderId}?sort=14&direction=d`,
  ];

  const htmlResults = await Promise.allSettled(
    urls.map((url) => fetchDriveFolderHTML(url))
  );

  const map = new Map<string, DriveItem>();
  for (const res of htmlResults) {
    if (res.status === 'fulfilled' && res.value) {
      const items = parseDriveHTML(res.value);
      for (const item of items) {
        if (!map.has(item.id)) {
          map.set(item.id, item);
        } else {
          const existing = map.get(item.id)!;
          if (!existing.size && item.size) existing.size = item.size;
          if (!existing.modified && item.modified)
            existing.modified = item.modified;
        }
      }
    }
  }

  const allItems = Array.from(map.values()).filter((i) => i.name);
  return sanitizeFiles(allItems);
}

export async function warmFolder(folderId: string): Promise<void> {
  const cached = folderCache.get(folderId);
  const now = Date.now();
  if (cached && now - cached.timestamp < CACHE_TTL_MS) return;

  try {
    const files = await fetchFolderFilesFromDrive(folderId);
    folderCache.set(folderId, { timestamp: Date.now(), files });
  } catch (err) {
    console.warn('Warming folder failed for', folderId, err);
  }
}

export async function getFolderContents(
  folderId: string,
  isRefresh = false
): Promise<{
  files: DriveItem[];
  cached?: boolean;
  ageMs?: number;
  stale?: boolean;
}> {
  const cached = folderCache.get(folderId);
  const now = Date.now();

  if (!isRefresh && cached && now - cached.timestamp < CACHE_TTL_MS) {
    return {
      files: cached.files,
      cached: true,
      ageMs: now - cached.timestamp,
    };
  }

  try {
    const files = await fetchFolderFilesFromDrive(folderId);
    folderCache.set(folderId, { timestamp: Date.now(), files });

    // Prewarm visible subfolders in background
    const subfolders = files
      .filter((f) => f.isFolder && !f.name.startsWith('_') && !f.name.startsWith('.'))
      .slice(0, 10);
    subfolders.forEach((sub) => {
      void warmFolder(sub.id);
    });

    return { files, cached: false };
  } catch (err) {
    if (cached) {
      return { files: cached.files, stale: true };
    }
    throw err;
  }
}

export async function searchLibrary(query: string): Promise<
  Array<DriveItem & { folderId: string }>
> {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  // Ensure root and initial subfolders are indexed on cold serverless instances
  if (!folderCache.has(DEFAULT_FOLDER_ID)) {
    try {
      const rootResult = await getFolderContents(DEFAULT_FOLDER_ID);
      const subfolders = rootResult.files
        .filter((f) => f.isFolder && !f.name.startsWith('_') && !f.name.startsWith('.'))
        .slice(0, 16);

      // Warm up subfolders with a short budget so serverless search responds quickly
      await Promise.race([
        Promise.allSettled(subfolders.map((sub) => warmFolder(sub.id))),
        new Promise((resolve) => setTimeout(resolve, 3500)),
      ]);
    } catch (err) {
      console.warn('Cold search warmup error:', err);
    }
  }

  const matches: Array<DriveItem & { folderId: string }> = [];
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

  return matches;
}
