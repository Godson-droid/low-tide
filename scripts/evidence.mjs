/**
 * Refresh preset pool snapshot and measured ladder evidence.
 * Keyless GeckoTerminal unless COINGECKO_API_KEY is set (CoinGecko API
 * onchain endpoints, labelled). Pacing respects free rate limits.
 */
import { writeFileSync } from 'node:fs';
import { buildExitPlan } from '../src/exit-maths.mjs';
import { analyseLadder, LADDER_CHUNKS } from '../src/quote-ladder.mjs';
import { CoinGeckoClient, normalisePools } from '../src/coingecko.mjs';
import { solanaRpc, USDC_MINT, mintChecks } from '../src/solana.mjs';

const PRESETS = {
  TWO: '7jHGjfwer6d7eMjvPuHJdxpRxsQk7TDZ7BxVyHEFpump',
  Punch: 'NV2RYH954cTJ3ckFUpvfqaQXU4ARqqDH3562nFSpump',
  snowball: 'Gbu7JAKhTVtGyRryg8cYPiKNhonXpUqbrZuCDjfUpump',
  ETCHY: 'GM8EysYT8NRSsoULdeYShbRsUdhoUoiB9EN4eW3YETCH',
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hasKey = Boolean(process.env.COINGECKO_API_KEY);
const client = hasKey ? new CoinGeckoClient() : null;
const source = hasKey
  ? 'CoinGecko API onchain endpoints with Demo key from environment'
  : 'keyless CoinGecko GeckoTerminal public API, no Demo key run';

async function geckoPools(mint, page, attempt = 0) {
  await sleep(6500);
  const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools?page=${page}`, { headers: { accept: 'application/json' } });
  if (r.status === 429 && attempt < 4) { await sleep(30000 * (attempt + 1)); return geckoPools(mint, page, attempt + 1); }
  if (!r.ok) throw new Error(`GeckoTerminal ${r.status}`);
  return r.json();
}
async function jupiterQuote(mint, amountRaw) {
  await sleep(350);
  const r = await fetch(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${mint}&outputMint=${USDC_MINT}&amount=${amountRaw}&slippageBps=300`);
  if (!r.ok) throw new Error(`Jupiter ${r.status}`);
  return r.json();
}

const snapshot = { fetchedAt: new Date().toISOString(), source, tokens: {} };
const runs = {};
for (const [symbol, mint] of Object.entries(PRESETS)) {
  const pools = [];
  for (let page = 1; page <= 2; page++) {
    const payload = hasKey ? await client.tokenPools(mint, page) : await geckoPools(mint, page);
    pools.push(...normalisePools(payload).map(p => ({ ...p, priceUsd: p.baseTokenPriceUsd })));
    if ((payload.data ?? []).length < 20) break;
  }
  const seen = new Set();
  const clean = pools.filter(p => p.reserveUsd > 100 && !seen.has(p.id) && seen.add(p.id));
  const deepest = [...clean].sort((a, b) => b.reserveUsd - a.reserveUsd)[0];
  const checks = await mintChecks(mint).catch(error => ({ error: error.message }));
  snapshot.tokens[symbol] = { mint, priceUsd: deepest.priceUsd, decimals: checks.decimals ?? 6, pools: clean };
  const totalReserveUsd = clean.reduce((s, p) => s + p.reserveUsd, 0);
  const positionUsd = Math.min(25000, Math.max(1000, Math.round(totalReserveUsd * 0.02 / 250) * 250));
  const plan = buildExitPlan({ positionUsd, pools: clean, days: 3, participationRate: 0.1 });
  let ladder = null;
  try {
    const rows = [];
    for (const chunks of LADDER_CHUNKS) {
      const amountRaw = Math.max(1, Math.floor(positionUsd / chunks / deepest.priceUsd * 10 ** (checks.decimals ?? 6)));
      const q = await jupiterQuote(mint, amountRaw);
      rows.push({ chunks, outUsdPerChunk: Number(q.outAmount) / 1e6, priceImpactBps: Number(q.priceImpactPct) * 10000,
        routeLabels: [...new Set((q.routePlan ?? []).map(x => x.swapInfo?.label).filter(Boolean))] });
    }
    ladder = analyseLadder({ positionUsd, rows });
  } catch (error) { ladder = { error: error.message }; }
  runs[symbol] = {
    mint, pools: clean.length, totalReserveUsd, positionUsd, checks,
    verdict: plan.verdict, complete: plan.base.complete, allocatedUsd: plan.base.allocatedUsd,
    unallocatedUsd: plan.base.unallocatedUsd, routedModelCostBps: plan.base.costBpsOnAllocated,
    stressedComplete: plan.stressed.complete, stressedModelCostBps: plan.stressed.costBpsOnAllocated,
    ladder,
    allocations: plan.base.allocations.map(a => ({ name: a.name, allocatedUsd: a.allocatedUsd, share: a.share, costBps: a.estimate.costBps })),
  };
  console.log(symbol, 'pools', clean.length, 'reserve', Math.round(totalReserveUsd), 'position', positionUsd,
    'ladder single bps', ladder?.single ? Math.round(ladder.single.costBps) : 'n/a',
    'best saving $', ladder?.best ? Math.round(ladder.best.savingUsdVsSingle) : 'n/a');
}
writeFileSync(new URL('../evidence/live-pools.json', import.meta.url), JSON.stringify(snapshot, null, 1));
writeFileSync(new URL('../evidence/live-run.json', import.meta.url),
  JSON.stringify({ fetchedAt: snapshot.fetchedAt, source, runs }, null, 1));
console.log('evidence written', snapshot.fetchedAt, source);
