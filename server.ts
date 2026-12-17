import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_FOLDER_ID,
  getFolderContents,
  searchLibrary,
  warmFolder,
} from './api/_lib/drive.js';

export { DEFAULT_FOLDER_ID };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use('/fonts', express.static(path.resolve(__dirname, 'public/fonts')));

  // API Routes
  app.get('/api/drive/folder/:folderId', async (req, res) => {
    const { folderId } = req.params;
    const isRefresh = req.query.refresh === 'true' || req.query.force === 'true';

    try {
      const result = await getFolderContents(folderId, isRefresh);
      res.setHeader('Cache-Control', 'no-store');
      res.json(result);
    } catch (err: any) {
      console.error('Failed to fetch folder items:', err);
      res.status(500).json({ error: err.message || 'Could not fetch folder' });
    }
  });

  // Global search across cached library
  app.get('/api/drive/search', async (req, res) => {
    const q = (req.query.q as string) || '';
    if (!q.trim()) {
      return res.json({ results: [] });
    }

    try {
      const results = await searchLibrary(q);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ results });
    } catch (err: any) {
      console.error('Search failed:', err);
      res.status(500).json({ error: err.message || 'Search failed' });
    }
  });

  // Warm primary folder on startup
  void warmFolder(DEFAULT_FOLDER_ID);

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
