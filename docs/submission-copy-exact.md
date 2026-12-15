# Low Tide exact submission copy, Long Tail

Track decision: Trading and Financial Markets, not Analytics Data and Media.
Reason, verified on the official listing 15 Dec 2026: Trading track says build
tools that help traders, LPs and treasuries find, size, execute and manage
positions on Solana, and names LP planners and execution tools. Its track
guidance says a tool for trading or managing money goes in Trading, while
Analytics is dashboards, research and publishing. Low Tide is an exit planner
for treasuries and LPs, so Trading is the correct track. One project, one
track. Deadline 15 Dec 2026 23:59 UTC, which is 16 Dec 00:59 WAT. Cash
3000, 2000, 1250 USDC for first to third, fourth and fifth API plans only.

Listing: https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data/

## Exact form fields

1. Link to Your Submission (required URL)
PENDING_PAGES_URL, expected https://godson-droid.github.io/low-tide/
Verify it loads live pools before pasting. Fallback if Pages fails: repo URL.

2. Public GitHub repository (required URL)
PENDING_REPO_URL, expected https://github.com/Godson-droid/low-tide

3. Demo video up to 3 minutes (required URL, YouTube Loom or X, anyone with link)
PENDING_VIDEO_URL. File prepared for Godson approval before upload:
workspace/your_files/low-tide-demo.mp4

4. Project name and one line pitch (required text)
Low Tide: measured exit cost for long tail Solana positions, live Jupiter
quote ladder, multi pool multi day exit plan under volume caps, wallet and
authority checks.

5. What role does CoinGecko API play in your project? (required text)
CoinGecko data drives every screen. Pool reserve, 24 hour volume, price
change, token price and pool identity for every Solana pool above a 100
dollar dust floor set the routing, the daily volume participation caps, the
cost curve, the ticker and the pool table, with zero volume pools capped at
zero allocation. The browser reads the CoinGecko GeckoTerminal public API
keyless, and the repo client src/coingecko.mjs implements CoinGecko API
onchain endpoints for search pools, token pools, pool by address and pool
OHLCV with a Demo or Pro key from the environment only, tested headers and
normalisers, source labelled in evidence either way. Data by CoinGecko API
is attributed in the interface wherever data is shown. The routing model was
graded preregistered on 100 long tail positions against live Jupiter quotes:
median absolute error 225 bps and 46 percent within the fixed band, against
527 bps and 4 percent for a naive flat fee baseline, failures published.

6. How does your project use Solana? (required text)
Solana mainnet pools are the exit venues and Jupiter quotes are Solana routes
to USDC. Long tail presets TWO, Punch, snowball and ETCHY plus any Solana
token mint. Mint authority, freeze authority, decimals, supply and holder
concentration are read from Solana RPC, and a pasted treasury wallet is read
with getTokenAccountsByOwner across both token programs so each balance
becomes its own exit plan. Read only throughout, paper planning only, no
transaction is sent and nothing is signed.

7. Team members X handles (required text)
@Lucykfp

8. Confirmation checkbox (required)
Tick only after Godson approves submission. Wording: reviewed track scope,
submission adheres to requirements, spam or non compliant submissions may
restrict future submissions.

Optional Tweet Link: leave blank unless Godson posts.
Optional feedback on building with CoinGecko API:
GeckoTerminal public pools route was fast to build on and CORS open. A free
Demo key route is coded in the repo. Analyst access claim closing 12 Dec
meant late entrants build keyless, so source labelling in evidence matters.
Optional Anything Else:
Validation preregistration, results with failures, live run evidence and
screenshots are in the repo under docs and evidence. Tests 35 passing.
Split ladder saving assumes chunk quotes refresh between chunks, printed on
screen. Holder concentration labels itself unavailable when public RPC rate
limits the call, rather than inventing a number.

## Pre submit gate

Repo public and secret scan clean, Pages live fetch verified in a normal
browser, video approved by Godson then uploaded public or unlisted anyone
with link, every URL above opened and checked, then submit only on Godson
explicit approval. Nothing submitted yet.
