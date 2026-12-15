# Validation preregistration, written before the run

Written 15 Dec 2026 before `scripts/validation.mjs` was executed. The pilot that
informed the design used 15 trending tokens with a single pool each; those
tokens are not excluded, but no parameter below was tuned on the validation
sample itself.

## Question

Does the Low Tide constant product routing model predict the real cost of
exiting a long tail Solana position better than a naive flat fee guess, when
both are graded against live Jupiter quotes?

## Sample

- Discovery: CoinGecko GeckoTerminal trending and new Solana pools, pages 1
  to 4 each, base tokens deduplicated.
- Long tail filter: total measured reserve across the token pools between
  10000 and 5000000 dollars, at least one pool with reserve above 100 dollars
  and measured 24h volume, price known. Stablecoins and wrapped majors
  excluded by mint list in the script.
- Selection: eligible tokens sorted by total reserve, then evenly spaced
  picks across the sorted list until 50 tokens, so liquidity bands are covered
  rather than only the deepest names.
- Positions: two per token, 0.5 percent and 2 percent of total measured
  reserve, clamped to 250 to 20000 dollars. Target 100 positions.
- Every pool returned for the token is used, dust floor reserve above 100
  dollars, no top 8 slice. Pool pages fetched until a short page or 2 pages (40 pools, dust floor applies).

## Predictions, graded identically

- Model: `allocateExit` across all pools, instant quote mode
  (`ignoreVolumeCaps`, because a Jupiter quote now is not volume capped),
  25 bps fee, quote reserve share 0.5.
- Naive baseline: flat 25 bps, fee only, no price impact.
- Secondary baseline: deepest pool alone, same constant product maths.
- Actual: live Jupiter lite quote to USDC for the full position. Actual cost
  bps is one minus USDC out over paper position value at the deepest pool
  CoinGecko price. Positions with no Jupiter route are recorded as failures,
  counted, and excluded from error scoring.
- Split check: one eighth chunk Jupiter quote per position, ladder saving
  recorded with the refresh assumption stated.

## Pass band and kill rule, fixed now

- Within band: absolute error at most max(100 bps, 50 percent of actual cost).
- Model passes only if median absolute error is below naive AND within band
  share is above naive.
- If either fails, verdict is STOP and Low Tide is not submitted on a numbers
  right claim. Failures and worst errors are published either way.

## Known limits

Jupiter quotes are not fills. Paper price comes from the deepest pool, so
actual cost includes any price disagreement between pools. GeckoTerminal
reserve can understate concentrated liquidity depth. One run, one day, no
claim about tomorrow.

Amendment before the successful run: first attempt hit GeckoTerminal 429 rate limits and completed only 4 positions, so pacing was slowed with retry backoff, discovery widened to 4 pages, and pool pages capped at 2. No scoring parameter changed.
