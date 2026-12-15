# Low Tide

Measured exit cost for long tail Solana positions. A treasury, LP or token team holding a position too large for one pool gets three things: a live Jupiter quote ladder showing what one trade now costs against splitting the exit into 2, 4, 8 or 16 chunks spaced out, a multi pool multi day allocation plan under volume participation caps with a fail closed verdict, and mint, freeze and holder concentration checks read from Solana RPC. Wallet paste turns a real treasury wallet into per token exit plans.

Built for Long Tail, Trading and Financial Markets with CoinGecko data, December 2026. Paper planning only, no transaction is sent and nothing is signed.

## Why measured first

Jupiter already aggregates pools instantly, so saving against the deepest pool alone is a strawman. The headline baseline is one trade now, quoted live. Split proceeds assume the chunk quote refreshes between chunks, which is what spacing the exit across days is for; that assumption is printed wherever the ladder appears, and price movement can erase the saving.

The routing model is second and labelled as a model: constant product estimate, quote side half the reserve, 25 bps fee unless a pool reports its own. It was graded before submission against live Jupiter quotes on 100 long tail positions with a preregistered pass band, a naive flat fee baseline, and published failures. See `docs/validation-preregistration.md` and `docs/validation-results.md`. If the model had scored no better than naive, the entry would have stopped; the kill rule was fixed before the run.

## Run it

No dependencies. Node 20 or newer.

```bash
npm test
npm run serve
# open http://127.0.0.1:8734/web/
npm run validate   # rerun the preregistered validation, several minutes, rate limited
npm run evidence   # refresh preset pools, ladder evidence and RPC checks
```

The page fetches live Solana pools in the browser from the CoinGecko GeckoTerminal public API, quotes from Jupiter lite API, and checks from Solana public RPC. If pool fetch is unavailable it falls back to a labelled snapshot of real pools in `evidence/live-pools.json` and says so on screen.

## How CoinGecko API is used

Pool reserve, 24h volume, 24h price change, token price and pool identity drive routing, caps, the cost curve, ticker and table. Every pool above a 100 dollar dust floor is used, no top eight slice, and zero volume pools receive zero allocation cap.

Two routes are coded:

- Browser: CoinGecko GeckoTerminal public endpoint, `api.geckoterminal.com/api/v2/networks/solana/tokens/{mint}/pools`, no key needed.
- Repo client `src/coingecko.mjs`: CoinGecko API onchain endpoints with a Demo key (`x-cg-demo-api-key`, host `api.coingecko.com/api/v3/onchain`) or Pro key (`x-cg-pro-api-key`, host `pro-api.coingecko.com/api/v3/onchain`), key read from `COINGECKO_API_KEY` in the environment only, never in browser or repo. See `.env.example`. Free Demo key: sign up at coingecko.com/en/api, open the API dashboard, create a Demo key. Search pools, token pools, pool by address and pool OHLCV are implemented with normalisers and tests. Validation and evidence scripts use the key route automatically when the environment variable is set and label the source either way.

Data by CoinGecko API, attributed in the interface wherever data is shown.

## How Solana is used

Solana mainnet pools are the exit venues. Long tail presets TWO, Punch, snowball and ETCHY, plus any Solana token mint. Jupiter quotes are Solana routes to USDC. Mint authority, freeze authority, decimals, supply and top holder concentration come from Solana RPC account reads. Wallet balances come from `getTokenAccountsByOwner` across both token programs. Read only throughout.

## Method and limits

Ladder: quote the full position, then one chunk at each split size, proceeds scaled by chunk count under the refresh assumption. Multi day schedule spreads the best split across the chosen window and checks it against measured daily volume participation, fail closed when the window cannot absorb it.

Model allocation: position split into 200 chunks, each chunk to the pool where it costs least given what is already routed there, capped at participation rate times daily volume times days per pool. Stressed figure halves reserves and volume, then reroutes. Unallocated money is named, never assumed sold.

Limits: Jupiter quotes are not fills. Constant product maths approximates concentrated liquidity. Reserve data can understate depth. Wash volume can inflate caps, so volume sanity flags sit beside every pool. Validation is one run on one day; reproduce it, numbers will move.

## Evidence

- `evidence/validation.json` and `docs/validation-results.md`: preregistered 100 position run, model against naive against deepest pool, worst errors and failures published.
- `evidence/live-pools.json`: real preset pool sets with fetch time and source label.
- `evidence/live-run.json`: per preset ladder, model plan and RPC checks from the same fetch.
- Tests cover maths hand checks, zero volume cap fail closed, ladder saving and schedule, mint parsing, holder concentration, wallet parsing, validation scoring and kill verdict, CoinGecko client headers and normalisers.
- Screenshots in `web/shots/`, desktop and mobile.

Interface built on Viola UI fintech patterns, free licence, patterns only, no assets copied.
