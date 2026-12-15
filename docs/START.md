# Long Tail start pack

Checked 15 Dec 2026 about 04:40 WAT. Deadline 15 Dec 23:59 UTC, 16 Dec 00:59 WAT. Track Trading and Financial Markets. Cash 3000, 2000, 1250 USDC. Fourth and fifth API plans only.

## Verified submission fields

Superteam listing requires live app or demo link, public GitHub repo, demo video up to 3 minutes viewable by link, README setup and env example without real keys, How CoinGecko API is used, How Solana is used, 2 to 4 screenshots or GIFs, attribution wherever data shown. Existing project feature from 1 Dec section only if applicable. This is a new project.

Judging usefulness, CoinGecko data at work, execution judge can run README, Solana integration, design demo. Track lens numbers right risk handled.

Form field inventory beyond listing text is not verified because that needs signed in Superteam flow. Parent browser task must open submit form before final hours and record exact fields, character limits, wallet and X handle fields. No submission or publish without Godson approval.

## CoinGecko free key route

Complimentary Analyst claim closed 12 Dec. Free Demo route remains CoinGecko API page, account signup, API dashboard create Demo key, no card stated on entry plans page. Demo limits found in official indexed page 10000 calls month, 30 calls minute, one key, onchain endpoints included. Earlier plan note said 100 calls minute, official indexed entry page says 30, use 30 in build assumptions. Header x-cg-demo-api-key, host api.coingecko.com/api/v3/onchain. Pro or Analyst header x-cg-pro-api-key, host pro-api.coingecko.com/api/v3/onchain. Never commit key. Live key creation needs browser sign in as Godson and was not done here.

Endpoints coded: search pools, Solana pool by address, token pools, pool OHLCV. Fields reserve_in_usd, volume_usd h24, pool fee percentage where present, ohlcv_list.

## Rival sweep and proof bar

Public GitHub sweep sampled, not full Superteam submission enumeration because submissions are not publicly enumerated on listing text read. Direct rivals found:

PoolMath LP reality check windows 1h 6h 24h. RangeLab CLMM planner backtester 42 range widths. Solana LP Risk Lab submitted 11 Dec, 50 tests, live app, decision log, RPC checks. RangeWise 100 ranges. DegenSurvivorship backtester paper ledger. SlipScope execution quality wallet audit 200 trades. TailExit direct exit scorer, single deepest pool impact at four sizes, max sensible position. TailGuard Quant survivorship backtester basis terminal. TailGuard risk scanner.

Conclusion LP planner and single pool exit score lanes are crowded and already strong. A regular exit cost page would lose. Differentiated claim: route one large position across multiple Solana pools and days at lowest marginal cost, with volume participation caps, stressed reserve and volume haircuts, single pool baseline saving, incomplete exit fail closed. Named user Solana treasury, LP or token team holding a position too large for one pool. That is not shown by TailExit single pool scorer.

Proof bar before submission: live CoinGecko run on three real Solana tokens or pool sets, allocation totals reconcile to position, routing saving against deepest pool shown with inputs, stressed case, incomplete case, at least 20 tests by submission, README judge run with free Demo key, screenshots, video under 3 minutes, attribution. Deductions today no live key run yet, no UI, concentrated liquidity model is estimate, fee and reserve share assumptions must stay visible, field already has submitted polished rivals, only about 20 hours to deadline at start and cap is 10 build hours.

## Template options for Godson pick, no UI built

1. Viola UI Fintech and AI UI Kit Free. Portfolio dashboard light dark, tabular money, charts tables. Licence page says free unlimited personal and commercial including client work, Geist SIL OFL. https://www.figma.com/community/file/1666017684356201498/viola-ui-fintech-ai-ui-kit-free
2. Nova Crypto Exchange Dashboard UI Kit. Ten screens design system components. Licence CC BY 4.0, credit required. https://www.figma.com/community/file/1708822631573972464/nova-crypto-exchange-dashboard-ui-kit
3. Onchain UI Kit Free Solana design system. Wallet dapp DeFi starter, dashboard templates in paid tiers caution. Licence free personal and commercial, do not resell or redistribute. https://www.figma.com/community/file/1682887434658025220/onchain-ui-kit-free-solana-figma-design-system

Recommendation Viola main base for number trust, Nova patterns for crypto density if Godson picks it. Confirm licence inside file before copying assets. Patterns only until then.

## Humanized name options

Low Tide, recommended, position leaving shallow liquidity. Shallow End. Way Out. Get Out Clean. Doorway. Low Water.

## Backend built

src/exit-maths.mjs single exit, max position cost cap, exit days, candle stats, multi pool greedy marginal allocation, stress haircuts, exit plan verdict. src/coingecko.mjs Demo and Pro client, pool and OHLCV normalisers. Tests 8 passing.

Next after template and name pick: live key, fetch three pool sets, interface, screenshots, repo, video, form inventory, submission only approval.
