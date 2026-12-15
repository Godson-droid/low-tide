# Validation results, 2026-12-15

Preregistration: docs/validation-preregistration.md, written before this run.
Source: keyless CoinGecko GeckoTerminal public API, no Demo key run. Actuals are live Jupiter lite quotes to USDC, not fills.

## Verdict: MODEL BEATS NAIVE

100 positions across 50 long tail tokens, 6 recorded failures or drops.

| Predictor | n | Median abs error bps | Mean abs error bps | Median signed error bps | Within band |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low Tide routing model | 100 | 225 | 709 | -208 | 46 (46%) |
| Naive flat 25 bps | 100 | 527 | 947 | -527 | 4 (4%) |
| Deepest pool alone | 100 | 119 | 560 | -60 | 80 (80%) |

Pass band fixed before the run: absolute error at most max(100 bps, 50 percent of actual).
Kill rule fixed before the run: model must beat naive on median absolute error and within band share, else stop.

## By liquidity band

- under 50k: 28 positions, model median abs error 213 bps, naive 546 bps, model within band 57 percent, naive 0 percent.
- over 1m: 4 positions, model median abs error 4,975 bps, naive 4,934 bps, model within band 0 percent, naive 50 percent.
- 50k to 250k: 38 positions, model median abs error 252 bps, naive 473 bps, model within band 45 percent, naive 0 percent.
- 250k to 1m: 30 positions, model median abs error 180 bps, naive 501 bps, model within band 43 percent, naive 7 percent.

## Split ladder check

Eight chunk split against single trade, 100 positions: median saving 308 bps, positive on 97 percent of positions. Assumption printed with the product: the chunk quote refreshes between chunks, so this is the value of spacing the exit out, not a guaranteed fill.

## Worst model errors, published

- MASK position $3,574 reserve $714,858: model 131 bps, actual 10,000 bps, naive 25 bps, route Meteora DLMM.
- TDCCP position $16,123 reserve $3,224,588: model 126 bps, actual 9,875 bps, naive 25 bps, route Raydium CLMM.
- TDCCP position $20,000 reserve $3,224,588: model 150 bps, actual 9,876 bps, naive 25 bps, route Raydium CLMM.
- MASK position $14,297 reserve $714,858: model 435 bps, actual 10,000 bps, naive 25 bps, route Meteora DLMM.
- HEIGHTS position $405 reserve $20,234: model 409 bps, actual 2,920 bps, naive 25 bps, route Dynamic Bonding Curve, Meteora DLMM.
- JIMMY position $3,947 reserve $197,353: model 418 bps, actual 2,470 bps, naive 25 bps, route Pump.fun Amm, BisonFi, Scorch.
- HEIGHTS position $250 reserve $20,234: model 266 bps, actual 2,174 bps, naive 25 bps, route Dynamic Bonding Curve, Meteora DLMM Pro.
- FLOAT position $15,815 reserve $790,763: model 414 bps, actual 1,458 bps, naive 25 bps, route Meteora DLMM, Raydium CP, Scorch.
- e/acc position $4,480 reserve $224,007: model 415 bps, actual 1,437 bps, naive 25 bps, route Pump.fun Amm, BisonFi.
- FIONA position $4,067 reserve $203,348: model 419 bps, actual 1,428 bps, naive 25 bps, route Pump.fun Amm, Whirlpool, Deriverse, BisonFi.

## Failures and drops

- SCRVAN eligibility: reserve 4541 volume 64
- 1 eligibility: reserve 0 volume 0
- CHAROC jupiter: Jupiter 400
- CHAROC jupiter: Jupiter 400
- Estela jupiter: Jupiter 400
- Estela jupiter: Jupiter 400

## Honest read of the secondary baseline

Deepest pool alone scored better than the routed model on this run: median absolute error 119 bps and 80 percent within band, against routed model 225 bps and 46 percent. Routing across many shallow pools with constant product maths underpredicts real cost, because Jupiter routes concentrate in deep concentrated liquidity while shallow pool reserves overstate usable depth. That is why the product headline is the measured Jupiter ladder and the routed model is presented as a planning bound with volume caps, not as the cost claim. Two tokens, MASK and TDCCP, quoted near total loss against CoinGecko paper price, consistent with manipulated or stale pool price; they are kept in the sample and published above rather than removed.

Full rows in evidence/validation.json. Reproduce with node scripts/validation.mjs. Numbers will move; the method and kill rule are the claim.
