import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
]);

app.use((req, res, next) => {
  let reqPath;
  try {
    reqPath = decodeURIComponent(req.path);
  } catch {
    return res.status(400).end();
  }
  if (
    BLOCKED_FILES.has(reqPath) ||
    reqPath.startsWith('/.') ||
    reqPath.startsWith('/node_modules')
  ) {
    return res.status(404).end();
  }
  next();
});

// Preserve compatibility with legacy Home links referencing Feedin.html
app.get('/Feedin.html', (_req, res) => {
  res.redirect(302, '/index.html');
});

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    index: 'index.html',
  })
);

app.use((_req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Feedin server running at http://0.0.0.0:${PORT}`);
});
