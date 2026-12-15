# Low Tide submission pack, Long Tail

Deadline 16 Dec 2026 00:59 WAT. Track Trading and Financial Markets. Cash 3000, 2000, 1250 USDC top three, fourth and fifth API plans only. Nothing published or submitted without Godson explicit approval.

## Draft copy

Title: Low Tide

One line: Measured exit cost for long tail Solana positions, live Jupiter quote ladder, multi pool multi day plan, wallet and authority checks.

Description: A treasury or token team holding a position too large for one Solana pool usually gets one score from a single pool tool and no plan. Low Tide starts with measurement: live Jupiter quotes for one trade now against splitting the exit into 2, 4, 8 or 16 chunks spaced out, with the quote refresh assumption printed beside the saving. Then it plans: every CoinGecko pool above a dust floor, marginal routing under daily volume participation caps, zero volume pools capped at zero, stressed reroute, dated schedule, and exactly how much cannot exit inside the window when liquidity is not there. Mint authority, freeze authority and holder concentration are read from Solana RPC, and a pasted treasury wallet becomes per token exit plans. Paper planning only, no transaction sent.

Proof: Preregistered validation on 100 long tail positions across 50 tokens against live Jupiter quotes: model median absolute error 225 bps and 46 percent within the fixed band, naive flat fee 527 bps and 4 percent, verdict MODEL BEATS NAIVE. Deepest pool alone scored 119 bps and 80 percent, published in the results, which is why the headline is the measured ladder. Eight chunk split median saving 308 bps, positive on 97 percent of positions under the refresh assumption. Tests 35 passing. Evidence in repo: preregistration written before the validation run, full rows, worst errors and failures published, preset ladder runs, screenshots desktop and mobile.

## Checklist before submit

- Godson approval to publish repo, deploy live link and submit.
- Public repo push, GitHub Pages workflow is in repo, verify live page loads pools, ladder and checks from a normal browser.
- Video under 3 minutes recorded from script below, Godson approves file before upload.
- Screenshots desktop and mobile in web/shots refreshed after final build.
- Superteam form field inventory signed in by parent browser: exact fields, limits, wallet, X handle. Not verified in this pack.
- CoinGecko Demo key live run if browser provides a key through secure route, then rerun evidence and label source. Otherwise keyless GeckoTerminal evidence label stands, stated honestly.
- Attribution visible: Data by CoinGecko API in sidebar and method section.
- README sections present: How CoinGecko API is used, How Solana is used, run instructions, env example without real keys.

## Video script, under 3 minutes

0:00 Problem. Long tail position, one pool too shallow, single pool score tells you it hurts and nothing else.
0:20 Open Low Tide, TWO preset live. Pools, reserves and volume are CoinGecko data, ticker moving.
0:40 Quote ladder. One trade now measured by Jupiter, then 2, 4, 8, 16 chunks. Saving number, refresh assumption on screen, say it plainly.
1:10 Multi day schedule and volume check. Best split spread across days, fits or fails closed.
1:35 Allocation across pools, caps, zero volume pool gets zero. Shrink window until unallocated amount is named.
2:00 Checks. Mint authority, freeze authority, top holders from Solana RPC. Paste wallet, click a balance, plan loads.
2:25 Validation panel. Preregistered 100 positions, model against naive, failures published in repo.
2:45 Method and limits. Measured first, model labelled, planning only. Close on ladder saving.

## Honest deductions

- Browser pool route is CoinGecko GeckoTerminal public API. CoinGecko API key client is coded and tested; live Demo key run depends on key availability through secure route, source labelled either way.
- Split ladder saving assumes chunk quotes refresh between chunks. Spacing and volume caps make it plausible, price movement can erase it.
- Constant product model approximates concentrated liquidity; fee assumed 25 bps where unreported. That is why the model was graded against Jupiter quotes instead of asserted.
- Rival lane is crowded and strong: Landed validation, ATOMIQ execution, TailGuard Quant, LP Risk Lab, TailExit. Low Tide claim is empirical ladder plus multi day volume capped plan plus wallet artifact, not a guaranteed win.
- No execution. Deliberate: planning tool, numbers right and risk handled is the track lens.
