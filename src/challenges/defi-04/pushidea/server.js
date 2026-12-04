const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const SECRET = process.env.SECRET || crypto.randomBytes(32).toString('hex');
const DIFFICULTY = 4;     // leading hex zeros required in the PoW hash
const WINDOW_MS = 1500;   // time allowed to solve (humans can't)
const SYMBOLS = ['floppy', 'tape', 'pager', 'robot', 'owl', 'seven'];

const used = new Map();   // challenge id -> expiresAt (anti-replay)

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const signChallenge = (c) =>
  hmac(['ch', c.id, c.challenge, c.issuedAt, c.expiresAt, c.difficulty].join('|'));

// Public spin algorithm: reels come from the winning hash (chars 8..13)
const reelsFromHash = (h) =>
  [0, 1, 2].map((i) => parseInt(h.slice(8 + i * 2, 10 + i * 2), 16) % SYMBOLS.length);

function makeToken(id) {
  const body = Buffer.from(JSON.stringify({ id, exp: Date.now() + 10 * 60 * 1000 })).toString('base64url');
  return body + '.' + hmac('tok|' + body);
}
function readToken(t) {
  if (!t || !t.includes('.')) return null;
  const [body, sig] = t.split('.');
  if (!safeEq(sig, hmac('tok|' + body))) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url').toString());
  return data.exp > Date.now() ? data : null;
}

setInterval(() => {
  const now = Date.now();
  for (const [id, exp] of used) if (exp < now) used.delete(id);
}, 30_000).unref();

// 1) Get a signed challenge
app.get('/api/challenge', (req, res) => {
  const issuedAt = Date.now();
  const c = {
    id: crypto.randomBytes(8).toString('hex'),
    challenge: crypto.randomBytes(16).toString('hex'),
    difficulty: DIFFICULTY,
    issuedAt,
    expiresAt: issuedAt + WINDOW_MS,
  };
  c.sig = signChallenge(c);
  res.set('X-Bot-Hint', 'Read /api/spec. Humans: go away.');
  res.json({ ...c, spec: '/api/spec' });
});

// Machine-readable rules (the only documentation humans won't read)
app.get('/api/spec', (req, res) => {
  res.json({
    goal: 'Prove you are a program.',
    steps: [
      'GET /api/challenge',
      `Find an integer nonce so that sha256(challenge + ":" + nonce) (hex) starts with ${DIFFICULTY} zeros`,
      `Compute reels from that winning hash: reels[i] = parseInt(hash.slice(8+2*i, 10+2*i), 16) % ${SYMBOLS.length}, i = 0..2`,
      `POST /api/verify within ${WINDOW_MS} ms with {id, challenge, issuedAt, expiresAt, difficulty, sig, nonce, reels}`,
      'Use the returned token as "Authorization: Bearer <token>" on GET /api/casino',
    ],
    symbols: SYMBOLS,
  });
});

// 2) Verify (real bot path)
app.post('/api/verify', (req, res) => {
  const deny = (why) => res.status(403).json({ ok: false, error: 'Access denied: biological lifeform suspected', why });
  const b = req.body || {};
  const c = { id: b.id, challenge: b.challenge, issuedAt: b.issuedAt, expiresAt: b.expiresAt, difficulty: b.difficulty };

  if (!c.id || !c.challenge || b.nonce === undefined || !Array.isArray(b.reels)) return deny('malformed');
  if (!safeEq(b.sig, signChallenge(c))) return deny('bad signature');
  if (c.difficulty !== DIFFICULTY) return deny('bad difficulty');
  if (Date.now() > c.expiresAt) return deny('too slow');
  if (used.has(c.id)) return deny('replay');
  used.set(c.id, c.expiresAt + 60_000);

  const hash = sha256(c.challenge + ':' + b.nonce);
  if (!hash.startsWith('0'.repeat(DIFFICULTY))) return deny('bad proof of work');
  if (JSON.stringify(reelsFromHash(hash)) !== JSON.stringify(b.reels)) return deny('wrong prediction');

  res.json({ ok: true, message: 'Welcome, machine.', token: makeToken(c.id), reels: b.reels.map((i) => SYMBOLS[i]) });
});

// 2b) Human path: looks like pure luck, but the server always lets you in.
//     The number of "bad luck" spins is random (0-2), the last spin is always a win.
const rnd = (n) => crypto.randomInt(n);
app.post('/api/luck', (req, res) => {
  const MAX = 3;
  const winAt = 1 + rnd(MAX);
  const spins = [];
  for (let i = 1; i <= winAt; i++) {
    if (i === winAt) { spins.push({ reels: [6, 6, 6], win: true }); continue; }
    const r = [6, 6, rnd(6)];                         // near miss: BOT BOT x
    const p = rnd(3); [r[2], r[p]] = [r[p], r[2]];    // shuffle the odd one out
    spins.push({ reels: r, win: false });
  }
  res.json({ ok: true, max: MAX, spins, token: makeToken('human-' + crypto.randomBytes(6).toString('hex')) });
});

// 3) Bots-only area
app.get('/api/casino', (req, res) => {
  const t = readToken((req.get('Authorization') || '').replace('Bearer ', ''));
  if (!t) return res.status(401).json({ ok: false, error: 'No token. Are you human?' });
  res.json({ ok: true, welcome: 'Salle de jeux 2046: humans banned, bots only.', balance: 1000 });
});

app.listen(PORT, () => console.log(`Bot Casino on http://localhost:${PORT}`));
