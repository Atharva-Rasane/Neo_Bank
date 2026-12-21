const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = { '/': ['index.html', 'text/html'], '/style.css': ['style.css', 'text/css'], '/app.js': ['app.js', 'text/javascript'] };
const port = Number(process.env.PORT || 3000);
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}
const key = process.env.LITHIC_API_KEY;
async function lithic(endpoint, method = 'GET', body) {
  const response = await fetch(`https://sandbox.lithic.com/v1/${endpoint}`, {
    method, headers: { Authorization: key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) { const error = new Error(`Lithic returned HTTP ${response.status}`); error.status = response.status; throw error; }
  return response.json();
}
function safeCard(card) {
  return { token: card.token, last4: card.last_four || card.pan?.slice(-4) || '0000', state: card.state, type: card.type, name: card.memo || 'Virtual card' };
}
function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
http.createServer(async (req, res) => {
  const route = new URL(req.url, 'http://localhost').pathname;
  if (route.startsWith('/api/')) {
    if (!key) return json(res, 503, { error: 'Lithic API key is missing' });
    if (req.method !== 'GET' && req.headers.origin !== `http://localhost:${port}` && req.headers.origin !== `http://127.0.0.1:${port}`) return json(res, 403, { error: 'Invalid request origin' });
    try {
      if (route === '/api/cards' && req.method === 'GET') return json(res, 200, { cards: (await lithic('cards')).data.map(safeCard) });
      if (route === '/api/cards' && req.method === 'POST') return json(res, 201, safeCard(await lithic('cards', 'POST', { type: 'VIRTUAL' })));
      const cardRoute = route.match(/^\/api\/cards\/([a-f0-9-]{36})\/(pause|resume)$/i);
      if (cardRoute && req.method === 'POST') return json(res, 200, safeCard(await lithic(`cards/${cardRoute[1]}`, 'PATCH', { state: cardRoute[2] === 'pause' ? 'PAUSED' : 'OPEN' })));
      if (route === '/api/accounts' && req.method === 'GET') {
        const accounts = (await lithic('financial_accounts')).data;
        return json(res, 200, { accounts: accounts.map(a => ({ type: a.type, status: a.status, last4: a.account_number?.slice(-4), name: a.nickname })) });
      }
      return json(res, 404, { error: 'Not found' });
    } catch (error) { return json(res, 502, { error: error.status ? error.message : 'Lithic connection failed' }); }
  }
  const file = files[route];
  if (!file || req.method !== 'GET') { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': `${file[1]}; charset=utf-8` });
  fs.createReadStream(path.join(__dirname, 'public', file[0])).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`Neo Bank running at http://localhost:${port}`));
