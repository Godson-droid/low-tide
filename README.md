# Low Tide

**Live:** https://godson-droid.github.io/low-tide/  
**Demo video, 103 seconds:** https://youtu.be/lFXKTT2LN3I  
**Validation:** [preregistration](docs/validation-preregistration.md) · [results with failures](docs/validation-results.md) · [full evidence rows](evidence/validation.json)

Measured exit cost for long tail Solana positions. A treasury, LP or token team holding a position too large for one pool gets three things: a live Jupiter quote ladder showing what one trade now costs against splitting the exit into 2, 4, 8 or 16 chunks spaced out, a multi pool multi day allocation plan under volume participation caps with a fail closed verdict, and mint, freeze and holder concentration checks. Wallet paste turns a real treasury wallet into per token exit plans.

Built for Long Tail, Trading and Financial Markets with CoinGecko data, December 2026. Paper planning only, no transaction is sent and nothing is signed.

![Low Tide desktop, live pools and measured quote ladder](web/shots/desktop.png)

![Low Tide mobile](web/shots/mobile.png)

## Proof, published either way

Preregistered before the run, graded against live Jupiter quotes to USDC on 100 long tail positions across 50 tokens. Pass band and kill rule were fixed before any quote was taken. If the model had scored no better than naive, the entry would have stopped.

| Predictor | Median absolute error | Within fixed band |
| --- | ---: | ---: |
| Low Tide routing model | 225 bps | 46 percent |
| Naive flat 25 bps | 527 bps | 4 percent |
| Deepest pool alone | 119 bps | 80 percent |

Verdict: MODEL BEATS NAIVE on both preregistered criteria. Eight chunk split median saving 308 bps, positive on 97 percent of positions, under the printed refresh assumption.

Honest secondary baseline: deepest pool alone scored better than the routed model. Routing across many shallow pools with constant product maths underpredicts real cost, because Jupiter routes concentrate in deep concentrated liquidity while shallow pool reserves overstate usable depth. That is why the headline is the measured Jupiter ladder and the routed model is a volume capped planning bound, not the cost claim. Worst errors and six failures or drops are published in [docs/validation-results.md](docs/validation-results.md), full rows in [evidence/validation.json](evidence/validation.json). Source label on that run: keyless CoinGecko GeckoTerminal public API, no Demo key run. Actuals are Jupiter quotes, not fills.

## Why measured first

Jupiter already aggregates pools instantly, so saving against the deepest pool alone is a strawman. The headline baseline is one trade now, quoted live. Split proceeds assume the chunk quote refreshes between chunks, which is what spacing the exit across days is for; that assumption is printed wherever the ladder appears, and price movement can erase the saving. The hero saving is signed: if splitting measures worse, Low Tide shows the negative number.

The routing model is second and labelled as a model: constant product estimate, quote side half the reserve, 25 bps fee unless a pool reports its own.

## Run it

No dependencies. Node 20 or newer.

```bash
npm test
npm run serve
# open http://127.0.0.1:8734/web/
npm run validate   # rerun the preregistered validation, several minutes, rate limited
npm run evidence   # refresh preset pools, ladder evidence and checks
```

The page fetches live Solana pools and holder distribution in the browser from the CoinGecko GeckoTerminal public API, quotes from Jupiter lite API, and authority checks from Solana public RPC. If pool fetch is unavailable it falls back to a labelled snapshot of real pools in `evidence/live-pools.json` and says so on screen.

## How CoinGecko API is used

Pool reserve, 24h volume, 24h price change, token price and pool identity drive routing, caps, the cost curve, ticker and table. Every pool the API returns above a 100 dollar dust floor is used, all pages, no top slice, and zero volume pools receive zero allocation cap. Pool price is the loaded token price even when the token sits on the quote side of the pair. Top holder concentration, holder count and distribution come from CoinGecko token info, with Solana RPC largest accounts as cross check.

Two routes are coded:

- Browser: CoinGecko GeckoTerminal public endpoints, `api.geckoterminal.com/api/v2/networks/solana/tokens/{mint}/pools` paged to exhaustion and `.../tokens/{mint}/info` for holders, no key needed.
- Repo client `src/coingecko.mjs`: CoinGecko API onchain endpoints with a Demo key (`x-cg-demo-api-key`, host `api.coingecko.com/api/v3/onchain`) or Pro key (`x-cg-pro-api-key`, host `pro-api.coingecko.com/api/v3/onchain`), key read from `COINGECKO_API_KEY` in the environment only, never in browser or repo. See `.env.example`. Free Demo key: sign up at coingecko.com/en/api, open the API dashboard, create a Demo key. Search pools, token pools, token info, pool by address and pool OHLCV are implemented with normalisers and tests. Validation and evidence scripts use the key route automatically when the environment variable is set and label the source either way.

Data by CoinGecko API, attributed in the interface wherever data is shown.

## How Solana is used

Solana mainnet pools are the exit venues. Long tail presets TWO, Punch, snowball and ETCHY, plus any Solana token mint. Jupiter quotes are Solana routes to USDC. Mint authority, freeze authority, decimals and supply come from Solana RPC account reads. Wallet balances come from `getTokenAccountsByOwner` across both token programs, listed in token units and priced from CoinGecko pool data when a balance is loaded into the planner. Read only throughout.

## Method and limits

Ladder: quote the full position, then one chunk at each split size, proceeds scaled by chunk count under the refresh assumption. Multi day schedule spreads the best split across the chosen window and checks it against measured daily volume participation, fail closed when the window cannot absorb it.

Model allocation: position split into 200 chunks, each chunk to the pool where it costs least given what is already routed there, capped at participation rate times daily volume times days per pool. Stressed figure halves reserves and volume, then reroutes. Unallocated money is named, never assumed sold.

Limits: Jupiter quotes are not fills. Constant product maths approximates concentrated liquidity. Reserve data can understate depth. Wash volume can inflate caps, so volume sanity flags sit beside every pool. Validation is one run on one day; reproduce it, numbers will move.

## Evidence

- [docs/validation-preregistration.md](docs/validation-preregistration.md) and [docs/validation-results.md](docs/validation-results.md): preregistered 100 position run, model against naive against deepest pool, worst errors and failures published.
- [evidence/validation.json](evidence/validation.json): full graded rows.
- [evidence/live-pools.json](evidence/live-pools.json): real preset pool sets, all pages, with fetch time, source label and CoinGecko holder info.
- [evidence/live-run.json](evidence/live-run.json): per preset ladder, model plan and checks from the same fetch.
- Tests cover maths hand checks, zero volume cap fail closed, ladder saving and schedule, mint parsing, holder concentration, wallet parsing, validation scoring and kill verdict, CoinGecko client headers, quote side pool price, pool pagination and token info normalisers. 38 tests passing.
- Screenshots embedded above, source files in `web/shots/`, desktop and mobile, taken at one consistent position size from live data.

Interface built on Viola UI fintech patterns, free licence, patterns only, no assets copied.

## Licence

MIT. See [LICENSE](LICENSE).
