# Bot Casino (reverse captcha)

Only programs get in. Humans are refused.

## Run
    npm install
    npm start            # http://localhost:3000
    npm run bot          # in another terminal: the bot that passes

## How it works
1. `GET /api/challenge` returns a signed (HMAC) challenge valid 1.5 s.
2. Bot finds `nonce` with `sha256(challenge:nonce)` starting with `0000` (proof of work).
3. Bot computes the 3 reels from the winning hash (public algorithm in `/api/spec`).
4. `POST /api/verify` with the answer. Server checks signature, expiry, replay, PoW, prediction.
5. Success returns a Bearer token for `GET /api/casino`.

## Tuning
- `DIFFICULTY` (server.js): 4 = ms for a bot, impossible by hand.
- `WINDOW_MS`: shorter = stricter.
- `SECRET` env var: fixed secret across restarts.

## Test with curl (will fail: too slow)
    curl localhost:3000/api/challenge
