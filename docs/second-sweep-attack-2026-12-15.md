# Long Tail second sweep and Low Tide attack, 15 Dec 2026

Run at Godson bar: sweep first, bar high, no regular, beat the field or do more research. Deadline 16 Dec 2026 00:59 WAT, about 20 hours from the 04:48 WAT start. Nothing published or submitted in this sweep.

## Enumeration honesty

Superteam submissions are not publicly enumerated on the listing page read today, so a proven full field cannot be claimed. This sweep enumerated the visible field through official listing, GitHub, dev.to, YouTube and marketplace pages across eight searches on 15 Dec 2026. Direct Trading track rivals and adjacent track exit tools are separated, because judging is per track and one project enters one track.

Official judging lens, Trading track listing read 15 Dec 2026: usefulness for a specific user, CoinGecko data at work, execution a judge can run, Solana integration, design and 3 minute demo. Track lens in plain words: are the numbers right, and is the risk handled. Cash 3000, 2000, 1250 USDC top three. Analyst claim closed 12 Dec; free Demo is 10000 credits a month with onchain endpoints, megafilter and wallet data from Analyst onwards.

## Visible field, direct Trading track

1. Landed. Wallet paste, per token landed value against paper price, pool fees read on chain, preregistered held out test on 200 positions against live Jupiter quotes, 174 of 200 within 10 percent, naive baseline 177, published honestly with the baseline beating the model. Live app and judge tour. Proof bar setter.
2. ATOMIQ. Atomic arbitrage for tokenized stocks, CoinGecko discovery, pools decoded from Solana, Kamino flash loan plus two swaps plus repay plus Jito tip in one transaction, dashboard, keyless GeckoTerminal and Jupiter. Execution depth nobody else shows; profit proof and landed transactions unverified in this sweep.
3. TailGuard Quant. Survivorship free backtester and net of slippage cross venue basis terminal, 13 Analyst endpoints, live demo, two side by side backtest passes on Analyst cohorts.
4. Degensurvivorship. Daily candle strategy workbench and paper ledger, survivor selected sample named honestly, dead pools included, costs and losses shown, demo video, Analyst key verified.
5. Solana LP Risk Lab. Submitted 11 Dec, live app, 50 tests, RPC mint freeze holder checks, OHLCV fee APR quartiles, conservative breakeven, decision log export, narrated video.
6. RangeWise. Orca LP range planner, real hourly CoinGecko data replayed against on chain liquidity, 100 ranges across past weeks, live app. Video link still placeholder in README read.
7. TailExit. Exit score with transparent breakdown, deepest pool impact at four sizes, maximum sensible position, trending board ranked by exit score, Analyst key verified live, zero dependency.
8. Ebbmark. Wallet tokens quoted sell value beside paper value, live app and video, read only.
9. SolTail Risk Terminal. Live pool discovery, RPC verification, exact CPMM and CLMM maths, position sizer, live app.
10. TailGuard. CLI risk and momentum scanner, transparent rules, live captures, Analyst mode. CLI presentation deduction.
11. Long Tail Momentum Screener. 233 coin screen, percentile momentum score, paper simulator, live demo. Regular screener, weakest proof.
12. SolPulse and GeckoGuard family. CLMM backtester, exact IL, time in range, entry slippage, MCP risk tools, deterministic tests, live links. Five tools shipped in one sprint reads breadth over depth.
13. Solana LP Backtester MCP. Raydium Orca Meteora planner, fee cross verification against native tiers, stress matrix, MCP, Blinks, x402. Surface heavy.

## Adjacent track exit tools, not direct rivals, still set the proof bar

ExitGuard, AI Agents: paper against realizable value, illiquidity trap score, whale shock stress, split exit plan with chunk count, spacing and slippage per chunk, live Jupiter quote, Web CLI MCP. This already does split exit, so Low Tide differentiator is narrower than claimed: multi pool marginal routing plus volume caps plus multi day schedule, not split exit itself.

Fillable, Analytics: signed exit receipt, five measurements, x402 paid agent calls on Solana mainnet, tokenized stock exits at 1k and 25k, wallet PnL bag check, liquidity events, public claim graded against outcome. Monetised and outcome graded.

Base Rate: 500 launchpad and age lookalikes, calibrated 24h and 7d mortality with Wilson intervals, held out Brier skill plus 10.33 percent across 1483 unseen pools, live app, Telegram bot, Blinks.

ExitLens, Analytics: megafilter scanner, exitability score, wallet risk report with percent exitable at 5 percent impact, holders, live app. Score stated as hypothesis.

Solana Pool Radar, Analytics: 500 pools, APR read from chain account per DEX, 180 day exact CLMM ranges, risk score traces to fields, impersonator ticker catch.

Nope Receipts: hash chained NOPE WATCH PAPER receipts locked before outcome, collapse probabilities graded by Brier, exit cost inside.

Sentinel agent: 8 Analyst endpoints, megafilter, RPC authority and holder checks, MCP, Blinks, x402, judge terminal, video.

## Proof bar scored

Scored as unaffiliated judge on the five official criteria, 5 each, public pages only, videos not watched in full, live apps not run end to end. Presentation read, not verdict.

- Landed 22.5 of 25. Validation and honesty carry it.
- ATOMIQ about 21. Execution novelty, profit proof gap.
- TailGuard Quant about 20.5. Analyst depth, survivorship framing.
- LP Risk Lab 20. Submitted, tested, complete.
- Degensurvivorship about 19.5. Honest sample, video, paper ledger.
- RangeWise about 19.5. Real replay, video gap.
- TailExit 19. Clean, Analyst verified, deepest pool only.
- Ebbmark about 18.5. Wallet artifact, narrower.
- SolTail about 18. Maths claims, thinner proof.
- TailGuard about 17.5. CLI.
- Momentum Screener about 16.5. Regular.
- Low Tide as it stands about 17. Differentiation real, numbers not yet right, no live link, no video, no repo, no validation.
- Low Tide strengthened as specified below about 20.5 to 21.5. Podium contender, still not favourite against Landed validation or ATOMIQ execution.

Winning bar in one line: deployed live app, Analyst grade data or RPC equivalent, a measured claim validated against Jupiter quotes or realised outcomes with a baseline and published failures, a named user artifact such as wallet report or execution plan, and a clean 3 minute story. Low Tide today clears only the named user and story parts.

## Attack on Low Tide, first hand

1. Fatal cap bug found and reproduced 15 Dec 2026. In allocateExit, a pool with zero daily volume gets volumeCapUsd Infinity, so a dead deep pool is uncapped. Reproduced: 10000 dollar exit allocated 9500 to a zero volume pool and 500 to the active pool, complete true. The test named zero volume pool gets no allocation asserts a tautology and passes while the bug ships. In a track judged on numbers right, this alone kills credibility until fixed with a real assertion.
2. Strawman baseline. Saving is measured against deepest pool alone, but Jupiter already aggregates routes across pools instantly. The honest baseline is a live Jupiter quote now and a Jupiter TWAP style split, not one pool. Against that baseline the headline saving may vanish or invert.
3. Model numbers are not credible for presets. Evidence run: 75000 dollar JUP exit routed cost 595 bps, BONK 640 bps, WIF 626 bps. Those are liquid majors where a live aggregator route costs a small fraction of that. Constant product with quote side half reserve overstates concentrated liquidity cost so hard that the saving is an artefact of a bad model applied twice.
4. Presets betray the long tail premise. JUP, BONK and WIF are the liquid head, not the tail where exit routing matters. No long tail token evidence, no wallet, no holder or authority checks.
5. Pool set truncated. Browser keeps reserve above 5000 dollars and slices top 8 pools, so shallow tail pools that routing claims to use are excluded before routing.
6. Multi day logic inconsistent. Allocation cost treats cumulative pool allocation as one trade with no reserve replenishment, while the schedule splits evenly across days and caps assume daily volume repeats. Price movement, liquidity migration and other sellers over the window are absent. Stress is a flat halving, not a measured decay.
7. Volume cap trusts 24h volume with only a churn flag. Wash volume still creates cap. No median volume from OHLCV, no liquidity event check.
8. CoinGecko API core is weak as shipped. Browser uses keyless GeckoTerminal; the CoinGecko API key client is coded and tested but has no live key run. Judges were told CoinGecko API data must drive the product, and rivals show Analyst endpoints live. GeckoTerminal is CoinGecko data, but the entry must prove it with a Demo key run through api.coingecko.com onchain endpoints, not only the public mirror.
9. Evidence inconsistency. Submission pack example says 25000 dollar JUP at 222 bps saving 454; evidence file run is 75000 dollar JUP at 595 bps. A judge comparing pack to evidence finds drift.
10. ExitGuard already ships split exit with whale shock and Jupiter quotes in AI Agents, Fillable grades exit claims against outcomes, Landed validates against Jupiter on 200 positions. Low Tide uniqueness survives only as multi pool marginal allocation under volume caps with a dated schedule and fail closed unallocated amount.

## Stronger concepts generated and killed

- Survivorship free backtester: killed, TailGuard Quant and Degensurvivorship own it with Analyst cohorts.
- Pool mortality odds: killed, Base Rate calibrated held out, Nope receipts graded.
- Exit score scanner: killed, TailExit, ExitLens, TailGuard, Sentinel.
- LP range planner: killed, RangeWise, Pool Radar, SolPulse, LP Risk Lab.
- Atomic arbitrage: killed for today, ATOMIQ has two weeks of Rust and flash loan plumbing; a one day copy loses.
- Tokenized stock premium and exit: killed as fresh pivot, Fillable already does stock exits and ATOMIQ tokenized stock arb; organiser prompt lane.
- Funding basis monitor: regular organiser prompt, no measured edge, killed.
- Agent pre trade veto receipts: killed, Nope, ExitGuard, Sentinel.
- Wallet execution quality report: organiser prompt, Fillable bag check and Landed adjacent; feasible with RPC signatures plus CoinGecko OHLCV, but proof would be anecdotal by deadline. Runner up only.
- Empirical quote ladder exit planner: survivor. Replace model headline with live Jupiter quotes at chunk sizes, CoinGecko pool discovery and OHLCV liquidity decay, validate the planner against held out Jupiter quotes and publish where it fails.

## Recommendation: strengthen by pivot inside Low Tide, or stop

Do not submit Low Tide as it stands. It is a regular concept in a crowded lane with a fatal cap bug and unvalidated numbers, below Godson bar.

Strengthen only if all of these land inside the remaining window, in this order:

1. Fix zero volume cap to zero, real assertion, rerun 28 tests plus new cap tests. Use all pools above a dust floor, no top 8 slice.
2. Headline becomes empirical: Jupiter quote ladder at 1, 2, 4, 8, 16 chunks now against Low Tide multi day plan, same token and size, divergence printed. Deepest pool baseline demoted to secondary.
3. Validation run before any claim: at least 100 long tail token positions across liquidity bands, model against live Jupiter quote, preregistered pass band, naive baseline beside it, failures published. This is the Landed bar; without it, no numbers right claim.
4. Long tail presets and evidence, not JUP BONK WIF. Wallet paste via Solana RPC balances priced by CoinGecko, mint freeze and holder checks via RPC, so the artifact is a treasury exit plan for a real wallet.
5. Live Demo key run through CoinGecko API onchain endpoints recorded in evidence, attribution visible, key never in browser or repo.
6. Deploy live link, public repo, video under 3 minutes, screenshots refreshed, form fields inventoried signed in. Submission only on Godson explicit approval.

Kill criteria: if validation shows model error worse than naive baseline with no empirical quote ladder replacement, or live link and video cannot land cleanly before deadline, stop and protect Codegeist. A podium shot with honest proof beats a regular entry; a regular entry at 17 of 25 does not clear the bar Godson set.

Sources read 15 Dec 2026: Superteam Trading listing, TailExit, ExitLens, Landed dev.to, LP Risk Lab, RangeWise, TailGuard, SolTail, TailGuard Quant, ATOMIQ, Momentum Screener, Degensurvivorship, ExitGuard, Fillable, Nope Receipts, Base Rate video description, Pool Radar video description, Sentinel marketplace page, CoinGecko free plan guide. Superteam submissions not publicly enumerated; visible field only.
