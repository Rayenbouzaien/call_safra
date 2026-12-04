// Run: node bot/solve.js [baseUrl]   (Node 18+)
const crypto = require('crypto');
const BASE = process.argv[2] || 'http://localhost:3000';
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

(async () => {
  const c = await (await fetch(BASE + '/api/challenge')).json();
  const zeros = '0'.repeat(c.difficulty);
  let nonce = 0, hash;
  while (!(hash = sha256(c.challenge + ':' + nonce)).startsWith(zeros)) nonce++;
  const reels = [0, 1, 2].map((i) => parseInt(hash.slice(8 + i * 2, 10 + i * 2), 16) % 6);

  const r = await fetch(BASE + '/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...c, nonce, reels }),
  });
  const v = await r.json();
  console.log('verify:', r.status, v);
  if (v.token) {
    const casino = await fetch(BASE + '/api/casino', { headers: { Authorization: 'Bearer ' + v.token } });
    console.log('casino:', await casino.json());
  }
})();
