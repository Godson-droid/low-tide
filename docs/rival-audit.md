# Low Tide rival audit, 15 Dec 2026

Bar: beat competitors, not participate. Sources checked today: Superteam listing, ExitLens, Landed, TailExit, Solana LP Risk Lab, RangeLab, PoolMath public repos and posts. Superteam submissions are not publicly enumerated, so this is the visible field, not a proven full field.

## Threats, strongest first

1. Landed. Wallet paste, per token landed value, on chain pool fees, preregistered model test on 200 held out positions against live Jupiter quotes, 174 of 200 within 10 percent, naive baseline 177, published honestly. Proof bar highest in lane. Weakness: single route now, no multi day plan.
2. ExitLens. Analyst megafilter scanner, exitability score, wallet risk report, holders, OHLCV chart, live app. Weakness: score is stated hypothesis, primary pool simulation.
3. Solana LP Risk Lab. Submitted 11 Dec, 50 tests, RPC mint freeze holder checks, decision log export, live app. Weakness: LP entry, not exit routing.
4. TailExit. Exit score with security flags, trending board, Analyst key verified live, zero dependency judge run. Weakness: deepest pool only, small sizes.
5. RangeLab. Exact CLMM maths, 180 day backtest, 42 width optimizer, verified live numbers. Weakness: LP ranges, not exits.
6. PoolMath. Honest insufficient data discipline, IL windows. Weakness: CLI, 24h windows.

## Where Low Tide stood before strengthening

Not clearly top tier. Deductions: no Analyst key so no megafilter or wallet endpoints, fee assumed 25 bps because pool_fee_percentage is null on Solana, constant product model overstates cost where concentrated liquidity aggregation is deep, 25 tests against 50, no wallet, no security checks, no live route validation. One genuine differentiator: marginal routing across multiple pools and days with volume caps, stress reroute and fail closed unallocated amount. Nobody visible does that; rivals score or simulate one pool or one route now.

## Strengthening applied same day

- Live Jupiter route cross check in the page: model routed bps against Jupiter price impact for the full position, route venues named, hard divergence flagged with instruction to trust the route for execution. Verified Jupiter lite quote API answers keyless with CORS; in sandbox browser fetch is blocked so panel labels itself unavailable, snapshot fallback pattern same as pools.
- Day by day schedule with plan JSON export, the artifact a treasury actually executes against.
- Sensitivity strip: fee 5, 25, 100 bps and quote reserve share 25 against 50 percent, assumptions quantified instead of buried.
- Volume sanity flag per pool, churn risk above 3x reserve, so wash volume does not silently create cap.
- Tests 28 passing.

## Verdict

Keep, do not kill, but do not call it favourite. After strengthening Low Tide is top tier on differentiation and honesty, mid tier on data depth. Realistic placement: podium contender in track if live link, video and form land cleanly; Landed and ExitLens are the entries to beat and both had Analyst access and more days. Remaining levers before deadline: Godson CoinGecko Demo key for a live key run, deploy live link, video, form inventory. No publish or submit without Godson approval.

## Pivot applied after second sweep attack, 15 Dec 2026

Second sweep scored Low Tide as it stood about 17 of 25 and found a fatal zero volume cap bug, a strawman deepest pool baseline, liquid head presets and no validation. Strengthening by pivot inside Low Tide:

- Zero volume cap fixed to zero with real assertions, all zero volume fails closed, participation bounds enforced. All pools above 100 dollar dust floor, no top eight slice.
- Headline is now empirical Jupiter quote ladder 1, 2, 4, 8, 16 chunks against one trade now, refresh assumption printed, multi day schedule with volume participation check. Deepest pool demoted to model curve.
- Preregistered validation on 100 long tail positions, model against naive flat fee against deepest pool, pass band and kill rule fixed before the run, failures published. See docs/validation-results.md.
- Long tail presets TWO, Punch, snowball, ETCHY. Wallet paste by Solana RPC, mint and freeze authority and holder concentration checks.
- Deploy prep in repo: GitHub Pages workflow, root redirect, screenshots refreshed. No publish or submit without Godson approval. CoinGecko Demo key run only if a key is provided through secure route, otherwise keyless GeckoTerminal source labelled.

Revised honest placement depends on validation verdict. If model beats naive with published failures and ladder evidence lands, podium contender about 20.5 to 21.5 of 25, still not favourite against Landed or ATOMIQ. If validation fails the kill rule, stop.
