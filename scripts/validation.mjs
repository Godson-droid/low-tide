/**
 * Preregistered validation, see docs/validation-preregistration.md.
 * Model vs naive flat fee vs deepest pool, graded against live Jupiter quotes
 * on 100 long tail positions. Writes evidence/validation.json and
 * docs/validation-results.md. Keyless GeckoTerminal unless COINGECKO_API_KEY
 * is set, in which case CoinGecko API onchain endpoints are used and labelled.
 */
import { writeFileSync } from 'node:fs';
import { allocateExit, estimateSingleExit } from '../src/exit-maths.mjs';
import { analyseLadder } from '../src/quote-ladder.mjs';
import { validationVerdict, liquidityBand, withinBand } from '../src/validation-stats.mjs';
import { CoinGeckoClient, normalisePools } from '../src/coingecko.mjs';
import { solanaRpc, USDC_MINT } from '../src/solana.mjs';

const EXCLUDED = new Set([
  USDC_MINT,
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
  'So11111111111111111111111111111111111111112', // wrapped SOL
  'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
  'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
  'cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFgh4hQv',
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
  '2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdtknnRMWGWjGWH',
]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hasKey = Boolean(process.env.COINGECKO_API_KEY);
const client = hasKey ? new CoinGeckoClient() : null;
const sourceLabel = hasKey
  ? 'CoinGecko API onchain endpoints with Demo key from environment'
  : 'keyless CoinGecko GeckoTerminal public API, no Demo key run';

async function gecko(path, attempt = 0) {
  await sleep(6500);
  const r = await fetch(`https://api.geckoterminal.com/api/v2${path}`, { headers: { accept: 'application/json' } });
  if (r.status === 429 && attempt < 4) { await sleep(30000 * (attempt + 1)); return gecko(path, attempt + 1); }
  if (!r.ok) throw new Error(`GeckoTerminal ${r.status} ${path}`);
  return r.json();
}
async function jupiterQuote(mint, amountRaw) {
  await sleep(350);
  const url = `https://lite-api.jup.ag/swap/v1/quote?inputMint=${mint}&outputMint=${USDC_MINT}&amount=${amountRaw}&slippageBps=300`;
  const r = await fetch(url, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`Jupiter ${r.status}`);
  return r.json();
}

async function discover() {
  const tokens = new Map();
  for (const kind of ['trending_pools', 'new_pools']) {
    for (let page = 1; page <= 4; page++) {
      const payload = await gecko(`/networks/solana/${kind}?page=${page}&include=base_token`);
      const included = Object.fromEntries((payload.included ?? []).map(x => [x.id, x]));
      for (const pool of payload.data ?? []) {
        const baseId = pool.relationships?.base_token?.data?.id;
        const mint = baseId?.replace('solana_', '');
        if (!mint || EXCLUDED.has(mint)) continue;
        if (!tokens.has(mint)) {
          tokens.set(mint, {
            mint,
            symbol: included[baseId]?.attributes?.symbol ?? pool.attributes.name.split('/')[0].trim(),
            discoveredReserveUsd: 0,
          });
        }
        tokens.get(mint).discoveredReserveUsd += Number(pool.attributes.reserve_in_usd) || 0;
      }
    }
  }
  return [...tokens.values()]
    .filter(t => t.discoveredReserveUsd >= 5000)
    .sort((a, b) => a.discoveredReserveUsd - b.discoveredReserveUsd);
}

async function tokenPools(mint) {
  const pools = [];
  for (let page = 1; page <= 2; page++) {
    const payload = hasKey
      ? await client.tokenPools(mint, page)
      : await gecko(`/networks/solana/tokens/${mint}/pools?page=${page}`);
    const batch = normalisePools(payload).map(p => ({ ...p, priceUsd: p.baseTokenPriceUsd }));
    pools.push(...batch);
    if ((payload.data ?? []).length < 20) break;
  }
  const seen = new Set();
  return pools.filter(p => p.reserveUsd > 100 && !seen.has(p.id) && seen.add(p.id));
}

const startedAt = new Date().toISOString();
const discovered = await discover();
console.log(`discovered ${discovered.length} candidate tokens, source: ${sourceLabel}`);
// Evenly spaced picks across the reserve sorted list, extra candidates for drops.
const picks = [];
const wanted = Math.min(75, discovered.length);
for (let i = 0; i < wanted; i++) picks.push(discovered[Math.floor(i * discovered.length / wanted)]);

const rows = [], failures = [], tokenSummaries = [];
for (const candidate of picks) {
  if (tokenSummaries.length >= 50) break;
  try {
    const pools = await tokenPools(candidate.mint);
    const totalReserveUsd = pools.reduce((s, p) => s + p.reserveUsd, 0);
    const totalDailyVolumeUsd = pools.reduce((s, p) => s + (p.dailyVolumeUsd ?? 0), 0);
    const deepest = [...pools].sort((a, b) => b.reserveUsd - a.reserveUsd)[0];
    if (!deepest || totalReserveUsd < 10000 || totalReserveUsd > 5000000 || !(deepest.priceUsd > 0) || totalDailyVolumeUsd <= 0) {
      failures.push({ symbol: candidate.symbol, mint: candidate.mint, stage: 'eligibility', reason: `reserve ${Math.round(totalReserveUsd)} volume ${Math.round(totalDailyVolumeUsd)}` });
      continue;
    }
    const supply = await solanaRpc('getTokenSupply', [candidate.mint]);
    const decimals = supply.value.decimals;
    let completed = 0;
    for (const reserveShare of [0.005, 0.02]) {
      const positionUsd = Math.min(20000, Math.max(250, totalReserveUsd * reserveShare));
      const amountRaw = Math.floor(positionUsd / deepest.priceUsd * 10 ** decimals);
      if (amountRaw <= 0) { failures.push({ symbol: candidate.symbol, stage: 'amount', reason: 'zero raw amount' }); continue; }
      try {
        const quote = await jupiterQuote(candidate.mint, amountRaw);
        const outUsd = Number(quote.outAmount) / 1e6;
        const actualCostBps = (1 - outUsd / positionUsd) * 10000;
        const model = allocateExit({ positionUsd, pools, ignoreVolumeCaps: true, chunks: 100 });
        const deepestModel = estimateSingleExit({ positionUsd, reserveUsd: deepest.reserveUsd });
        let ladderSavingBps = null;
        try {
          const chunkQuote = await jupiterQuote(candidate.mint, Math.max(1, Math.floor(amountRaw / 8)));
          const ladder = analyseLadder({ positionUsd, rows: [
            { chunks: 1, outUsdPerChunk: outUsd },
            { chunks: 8, outUsdPerChunk: Number(chunkQuote.outAmount) / 1e6 },
          ]});
          ladderSavingBps = ladder.best.savingBpsVsSingle;
        } catch { /* ladder optional per position, recorded null */ }
        rows.push({
          symbol: candidate.symbol, mint: candidate.mint, band: liquidityBand(totalReserveUsd),
          pools: pools.length, totalReserveUsd, totalDailyVolumeUsd, positionUsd, reserveShare,
          priceUsd: deepest.priceUsd, actualCostBps,
          modelCostBps: model.costBpsOnAllocated, naiveCostBps: 25,
          deepestCostBps: deepestModel.costBps,
          modelWithinBand: withinBand(model.costBpsOnAllocated, actualCostBps),
          naiveWithinBand: withinBand(25, actualCostBps),
          ladderSavingBps,
          routeLabels: [...new Set((quote.routePlan ?? []).map(x => x.swapInfo?.label).filter(Boolean))],
        });
        completed++;
      } catch (error) {
        failures.push({ symbol: candidate.symbol, mint: candidate.mint, stage: 'jupiter', positionUsd, reason: error.message });
      }
    }
    if (completed) tokenSummaries.push({ symbol: candidate.symbol, mint: candidate.mint, pools: pools.length, totalReserveUsd, band: liquidityBand(totalReserveUsd), positions: completed });
    console.log(`${candidate.symbol} reserve $${Math.round(totalReserveUsd)} pools ${pools.length} positions ${completed} total rows ${rows.length}`);
  } catch (error) {
    failures.push({ symbol: candidate.symbol, mint: candidate.mint, stage: 'fetch', reason: error.message });
    console.log(`${candidate.symbol} FAILED ${error.message}`);
  }
}

const verdict = validationVerdict(rows);
const byBand = {};
for (const band of [...new Set(rows.map(r => r.band))]) {
  byBand[band] = validationVerdict(rows.filter(r => r.band === band));
}
const worst = [...rows].sort((a, b) =>
  Math.abs(b.modelCostBps - b.actualCostBps) - Math.abs(a.modelCostBps - a.actualCostBps)).slice(0, 10);
const ladderRows = rows.filter(r => Number.isFinite(r.ladderSavingBps));
const evidence = {
  startedAt, finishedAt: new Date().toISOString(), sourceLabel,
  preregistration: 'docs/validation-preregistration.md',
  discoveredTokens: discovered.length, tokensCompleted: tokenSummaries.length,
  positions: rows.length, failures, verdict, byBand,
  ladder: {
    n: ladderRows.length,
    medianSavingBps: ladderRows.length
      ? [...ladderRows].sort((a, b) => a.ladderSavingBps - b.ladderSavingBps)[Math.floor(ladderRows.length / 2)].ladderSavingBps : null,
    sharePositive: ladderRows.length ? ladderRows.filter(r => r.ladderSavingBps > 0).length / ladderRows.length : null,
    assumption: 'eight chunk quote refreshes between chunks',
  },
  worstModelErrors: worst, tokenSummaries, rows,
};
writeFileSync(new URL('../evidence/validation.json', import.meta.url), JSON.stringify(evidence, null, 1));

const fmt = v => v == null ? 'n/a' : Math.round(v).toLocaleString('en-US');
const scoreLine = (name, s) => `| ${name} | ${s.n} | ${fmt(s.medianAbsErrorBps)} | ${fmt(s.meanAbsErrorBps)} | ${fmt(s.medianSignedErrorBps)} | ${s.withinBand} (${Math.round(s.withinBandShare * 100)}%) |`;
const md = `# Validation results, ${startedAt.slice(0, 10)}

Preregistration: docs/validation-preregistration.md, written before this run.
Source: ${sourceLabel}. Actuals are live Jupiter lite quotes to USDC, not fills.

## Verdict: ${verdict.verdict}

${rows.length} positions across ${tokenSummaries.length} long tail tokens, ${failures.length} recorded failures or drops.

| Predictor | n | Median abs error bps | Mean abs error bps | Median signed error bps | Within band |
| --- | ---: | ---: | ---: | ---: | ---: |
${scoreLine('Low Tide routing model', verdict.model)}
${scoreLine('Naive flat 25 bps', verdict.naive)}
${scoreLine('Deepest pool alone', verdict.deepest)}

Pass band fixed before the run: absolute error at most max(100 bps, 50 percent of actual).
Kill rule fixed before the run: model must beat naive on median absolute error and within band share, else stop.

## By liquidity band

${Object.entries(byBand).map(([band, v]) => `- ${band}: ${v.model.n} positions, model median abs error ${fmt(v.model.medianAbsErrorBps)} bps, naive ${fmt(v.naive.medianAbsErrorBps)} bps, model within band ${Math.round(v.model.withinBandShare * 100)} percent, naive ${Math.round(v.naive.withinBandShare * 100)} percent.`).join('\n')}

## Split ladder check

Eight chunk split against single trade, ${evidence.ladder.n} positions: median saving ${fmt(evidence.ladder.medianSavingBps)} bps, positive on ${evidence.ladder.sharePositive == null ? 'n/a' : Math.round(evidence.ladder.sharePositive * 100) + ' percent'} of positions. Assumption printed with the product: the chunk quote refreshes between chunks, so this is the value of spacing the exit out, not a guaranteed fill.

## Worst model errors, published

${worst.map(r => `- ${r.symbol} position $${fmt(r.positionUsd)} reserve $${fmt(r.totalReserveUsd)}: model ${fmt(r.modelCostBps)} bps, actual ${fmt(r.actualCostBps)} bps, naive 25 bps, route ${r.routeLabels.join(', ') || 'unlabelled'}.`).join('\n')}

## Failures and drops

${failures.length ? failures.map(f => `- ${f.symbol} ${f.stage}: ${f.reason}`).join('\n') : '- None.'}

## Honest read of the secondary baseline

Deepest pool alone is reported beside the routed model in the table above. If it scores better, that is published, not buried: routing across many shallow pools with constant product maths can underpredict real cost because Jupiter routes concentrate in deep concentrated liquidity while shallow pool reserves overstate usable depth. That is why the product headline is the measured Jupiter ladder and the routed model is a planning bound with volume caps, not the cost claim. Tokens quoting near total loss against CoinGecko paper price are kept in the sample and published in worst errors rather than removed.

Full rows in evidence/validation.json. Reproduce with node scripts/validation.mjs. Numbers will move; the method and kill rule are the claim.
`;
writeFileSync(new URL('../docs/validation-results.md', import.meta.url), md);
console.log(md);
