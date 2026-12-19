import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiApp } from './serverApp.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

async function startServer() {
  const app = createApiApp();
  const server = http.createServer(app);

  const pdfjsRoot = path.join(__dirname, 'node_modules', 'pdfjs-dist');
  for (const assetDir of ['cmaps', 'standard_fonts', 'wasm']) {
    const dirPath = path.join(pdfjsRoot, assetDir);
    if (fs.existsSync(dirPath)) {
      app.use(`/pdfjs/${assetDir}`, express.static(dirPath, { maxAge: '1d' }));
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
