const fs = require('fs');
const http = require('http');
const path = require('path');
const { analyzePageSpeed } = require('./utils/pageSpeedAnalyzer');
const { normalizeHttpUrl } = require('./utils/urlValidator');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const REPORTS_DIR = path.resolve(__dirname, 'reports');

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'POST' && requestUrl.pathname === '/api/analyze') {
      await handleAnalyze(req, res);
      return;
    }

    if (req.method === 'GET' && requestUrl.pathname.startsWith('/reports/')) {
      serveFile(res, REPORTS_DIR, requestUrl.pathname.replace('/reports/', ''));
      return;
    }

    if (req.method === 'GET') {
      const fileName = requestUrl.pathname === '/' ? 'index.html' : requestUrl.pathname.slice(1);
      serveFile(res, PUBLIC_DIR, fileName);
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed.' });
  } catch (error) {
    sendJson(res, error.statusCode || 500, { error: error.message || 'Unexpected server error.' });
  }
});

server.setTimeout(0);

server.listen(PORT, () => {
  console.log(`PageSpeed UI is running at http://localhost:${PORT}`);
});

async function handleAnalyze(req, res) {
  const body = await readJsonBody(req);
  let url;

  try {
    url = normalizeHttpUrl(body.url);
  } catch (error) {
    error.statusCode = 400;
    throw error;
  }

  const result = await analyzePageSpeed(url);

  sendJson(res, 200, { result });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk;

      if (body.length > 1024 * 1024) {
        reject(new Error('Request body is too large.'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(new Error('Request body must be valid JSON.'));
      }
    });

    req.on('error', reject);
  });
}

function serveFile(res, baseDir, requestedFile) {
  const safePath = path.resolve(baseDir, requestedFile);

  if (!isPathInside(safePath, baseDir)) {
    sendJson(res, 403, { error: 'Forbidden.' });
    return;
  }

  if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
    sendJson(res, 404, { error: 'File not found.' });
    return;
  }

  res.writeHead(200, { 'Content-Type': getContentType(safePath) });
  fs.createReadStream(safePath).pipe(res);
}

function isPathInside(filePath, baseDir) {
  const relativePath = path.relative(baseDir, filePath);
  return relativePath && !relativePath.startsWith('..') && !path.isAbsolute(relativePath);
}

function getContentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const types = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.pdf': 'application/pdf',
  };

  return types[extension] || 'application/octet-stream';
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}
