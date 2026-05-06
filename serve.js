// ============================================================
// Petit serveur de développement, sans dépendance.
//
// Pourquoi : les modules ES (`<script type="module">`) ne peuvent
// pas être chargés via `file://`. Il faut un serveur HTTP.
//
// USAGE :
//   node serve.js
//   puis ouvrir http://localhost:8000 dans le navigateur
//
// Ctrl+C pour arrêter.
// ============================================================

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = 8000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.ico':  'image/x-icon',
};

const server = http.createServer((req, res) => {
  // Sécurité : empêche les chemins ../../ qui sortent de ROOT
  const reqPath = decodeURIComponent(req.url.split('?')[0]);
  const target  = reqPath === '/' ? '/index.html' : reqPath;
  const fullPath = path.join(ROOT, target);

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found : ' + target);
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`ProtoCell en écoute sur http://localhost:${PORT}`);
  console.log('Ctrl+C pour arrêter.');
});
