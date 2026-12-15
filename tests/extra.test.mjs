import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateSingleExit, maxPositionForCost, exitDays, candleStats, allocateExit, buildExitPlan, stressPool } from '../src/exit-maths.mjs';
import { CoinGeckoClient, normalisePool, normalisePools, normaliseOhlcv, normaliseTokenInfo, collectTokenPools } from '../src/coingecko.mjs';

const pools = [
  { id:'a', name:'A / SOL', reserveUsd:1200000, dailyVolumeUsd:700000, feeBps:25 },
  { id:'b', name:'B / SOL', reserveUsd:400000, dailyVolumeUsd:900000, feeBps:25 },
  { id:'c', name:'C / USDC', reserveUsd:180000, dailyVolumeUsd:120000, feeBps:25 },
];

test('allocation totals reconcile to position when complete', () => {
  const plan = buildExitPlan({ positionUsd:75000, pools, days:3, participationRate:0.1 });
  assert.equal(plan.base.complete, true);
  assert.ok(Math.abs(plan.base.allocatedUsd - 75000) < 0.01);
  assert.ok(Math.abs(plan.base.allocations.reduce((s,a)=>s+a.share,0) - 1) < 1e-6);
});
test('routing never costs more than deepest pool alone', () => {
  for (const pos of [1000, 10000, 50000, 150000]) {
    const plan = buildExitPlan({ positionUsd:pos, pools, days:5, participationRate:0.2 });
    if (plan.base.complete) assert.ok(plan.base.costUsd <= plan.singlePoolBaseline.estimate.costUsd + 1e-6);
  }
});
test('longer window never reduces allocated amount', () => {
  const short = allocateExit({ positionUsd:200000, pools, days:1, participationRate:0.05 });
  const long = allocateExit({ positionUsd:200000, pools, days:10, participationRate:0.05 });
  assert.ok(long.allocatedUsd >= short.allocatedUsd);
});
test('higher participation never reduces allocated amount', () => {
  const low = allocateExit({ positionUsd:200000, pools, days:2, participationRate:0.02 });
  const high = allocateExit({ positionUsd:200000, pools, days:2, participationRate:0.3 });
  assert.ok(high.allocatedUsd >= low.allocatedUsd);
});
test('stress halves reserve and volume and raises cost', () => {
  const s = stressPool(pools[0]);
  assert.equal(s.reserveUsd, 600000); assert.equal(s.dailyVolumeUsd, 350000);
  const plan = buildExitPlan({ positionUsd:75000, pools, days:3, participationRate:0.1 });
  assert.ok(plan.stressed.costUsd > plan.base.costUsd);
});
test('stress haircut bounds enforced', () => {
  assert.throws(() => stressPool(pools[0], { reserveHaircut:1 }), RangeError);
  assert.throws(() => stressPool(pools[0], { volumeHaircut:-0.1 }), RangeError);
});
test('verdict bands', () => {
  assert.equal(buildExitPlan({ positionUsd:100, pools, days:3, participationRate:0.1 }).verdict, 'EXITABLE');
  assert.equal(buildExitPlan({ positionUsd:900000, pools, days:1, participationRate:0.01 }).verdict, 'NOT EXITABLE IN WINDOW');
});
test('single exit cost rises with size and fee', () => {
  const small = estimateSingleExit({ positionUsd:1000, reserveUsd:100000, feeBps:25 });
  const big = estimateSingleExit({ positionUsd:20000, reserveUsd:100000, feeBps:25 });
  const pricey = estimateSingleExit({ positionUsd:1000, reserveUsd:100000, feeBps:100 });
  assert.ok(big.costBps > small.costBps); assert.ok(pricey.costBps > small.costBps);
});
test('reserve share assumption is visible and moves estimate', () => {
  const half = estimateSingleExit({ positionUsd:10000, reserveUsd:100000, feeBps:0, reserveShare:0.5 });
  const thin = estimateSingleExit({ positionUsd:10000, reserveUsd:100000, feeBps:0, reserveShare:0.25 });
  assert.ok(thin.costBps > half.costBps); assert.equal(thin.quoteReserveUsd, 25000);
});
test('max position grows with reserve', () => {
  assert.ok(maxPositionForCost({ reserveUsd:200000, maxCostBps:200 }) > maxPositionForCost({ reserveUsd:100000, maxCostBps:200 }));
});
test('exit days ceil and participation bounds', () => {
  assert.equal(exitDays({ positionUsd:10001, dailyVolumeUsd:100000, participationRate:0.1 }).wholeDays, 2);
  assert.throws(() => exitDays({ positionUsd:1, dailyVolumeUsd:1, participationRate:0 }), RangeError);
});
test('candle stats flat series has zero drawdown and volatility', () => {
  const s = candleStats([1,2,3].map(t => ({ timestamp:t, open:5, high:5, low:5, close:5, volume:10 })));
  assert.equal(s.maxDrawdown, 0); assert.equal(s.realisedVolatilityPerCandle, 0); assert.equal(s.totalReturn, 0);
});
test('zero volume pool gets no allocation under caps', () => {
  const dead = { id:'z', name:'Z', reserveUsd:1000000, dailyVolumeUsd:0 };
  const active = { id:'a', name:'A', reserveUsd:100000, dailyVolumeUsd:100000 };
  const r = allocateExit({ positionUsd:10000, pools:[dead, active], days:1, participationRate:0.1 });
  assert.equal(r.allocations.find(a => a.id === 'z'), undefined);
  assert.equal(r.allocatedUsd, 10000);
  assert.equal(r.allocations[0].volumeCapUsd, 10000);
});
test('all zero volume fails closed with nothing allocated', () => {
  const r = allocateExit({ positionUsd:10000, pools:[{ id:'z', name:'Z', reserveUsd:1000000, dailyVolumeUsd:0 }], days:30, participationRate:1 });
  assert.equal(r.allocatedUsd, 0); assert.equal(r.unallocatedUsd, 10000); assert.equal(r.complete, false);
});
test('ignoreVolumeCaps is explicit instant quote mode only', () => {
  const r = allocateExit({ positionUsd:10000, pools:[{ id:'z', name:'Z', reserveUsd:1000000, dailyVolumeUsd:0 }], ignoreVolumeCaps:true });
  assert.equal(r.allocatedUsd, 10000); assert.equal(r.allocations[0].volumeCapUsd, null);
  assert.throws(() => allocateExit({ positionUsd:100, pools, participationRate:0 }), RangeError);
  assert.throws(() => allocateExit({ positionUsd:100, pools, participationRate:1.5 }), RangeError);
});
test('chunk count bounds enforced', () => {
  assert.throws(() => allocateExit({ positionUsd:100, pools, chunks:0 }), RangeError);
  assert.throws(() => allocateExit({ positionUsd:100, pools, chunks:10001 }), RangeError);
});
test('normalise pool defaults fee and filters empty reserves', () => {
  const p = normalisePool({ attributes:{ address:'x', name:'X / SOL', reserve_in_usd:'5000', volume_usd:{ h24:'100' } } });
  assert.equal(p.feeBps, 25); assert.equal(p.dailyVolumeUsd, 100);
  assert.equal(normalisePools({ data:[{ attributes:{ address:'y', reserve_in_usd:'0' } }] }).length, 0);
});
test('client pro header and error status surfaced', async () => {
  let seen;
  const ok = new CoinGeckoClient({ apiKey:'k', apiType:'pro', fetchImpl: async (url, opts) => { seen = { url:String(url), opts }; return { ok:true, json: async () => ({}) }; } });
  await ok.searchPools('JUP');
  assert.match(seen.url, /pro-api\.coingecko\.com/); assert.equal(seen.opts.headers['x-cg-pro-api-key'], 'k');
  const bad = new CoinGeckoClient({ fetchImpl: async () => ({ ok:false, status:429, json: async () => ({}) }) });
  await assert.rejects(() => bad.pool('x'), /429/);
  assert.throws(() => new CoinGeckoClient({ apiType:'nope' }), RangeError);
});
test('ohlcv normaliser drops malformed rows', () => {
  const rows = normaliseOhlcv({ data:{ attributes:{ ohlcv_list:[[1,1,1,1,1,5],['x',1,1,1,1,5]] } } });
  assert.equal(rows.length, 1);
});

import { exitSchedule, sensitivity, volumeSanity } from '../src/exit-maths.mjs';
test('schedule splits allocation across days and reconciles', () => {
  const plan = buildExitPlan({ positionUsd:75000, pools, days:3, participationRate:0.1 });
  const rows = exitSchedule(plan, 3);
  assert.equal(rows.length, 3);
  assert.ok(Math.abs(rows.reduce((s,r)=>s+r.totalUsd,0) - 75000) < 0.01);
});
test('sensitivity fee and reserve share move cost the right way', () => {
  const s = sensitivity({ positionUsd:25000, pools, days:3, participationRate:0.1 });
  assert.ok(s.fee100 > s.fee25 && s.fee25 > s.fee5);
  assert.ok(s.share25 > s.share50);
});
test('volume sanity flags churn', () => {
  assert.equal(volumeSanity({ reserveUsd:1000, dailyVolumeUsd:5000 }).flag, 'churn risk');
  assert.equal(volumeSanity({ reserveUsd:1000, dailyVolumeUsd:500 }).flag, 'normal');
});

test('quote side pool price is the loaded token price, not the base token', () => {
  const rec = { attributes:{ address:'p', name:'BEAT / TWO', reserve_in_usd:'5000', base_token_price_usd:'0.0006', quote_token_price_usd:'0.001', token_price_usd:'0.001' },
    relationships:{ base_token:{ data:{ id:'solana_BEAT' } }, quote_token:{ data:{ id:'solana_TWO' } } } };
  assert.equal(normalisePool(rec, 'TWO').priceUsd, 0.001);
  const noTokenPrice = structuredClone(rec); delete noTokenPrice.attributes.token_price_usd;
  assert.equal(normalisePool(noTokenPrice, 'TWO').priceUsd, 0.001);
  assert.equal(normalisePool(noTokenPrice, 'BEAT').priceUsd, 0.0006);
});
test('pool pagination walks past page two and dedupes', async () => {
  const pages = [1,2,3].map(page => ({ data: Array.from({ length: page < 3 ? 20 : 5 }, (_, i) => ({
    attributes:{ address:'p' + ((page - 1) * 20 + i), reserve_in_usd:'500', volume_usd:{ h24:'10' } } })) }));
  pages[2].data.push(pages[0].data[0]);
  const pools = await collectTokenPools(async page => pages[page - 1], 'TWO');
  assert.equal(pools.length, 45);
});
test('token info holder distribution normalises to shares', () => {
  const info = normaliseTokenInfo({ data:{ attributes:{ address:'TWO', symbol:'TWO', decimals:6,
    holders:{ count:10166, distribution_percentage:{ top_10:'17.5931', '11_20':'8.7099', rest:'62.2063' }, last_updated:'2026-12-15T09:18:13Z' },
    mint_authority:'no', freeze_authority:'no' } } });
  assert.ok(Math.abs(info.holders.top10Share - 0.175931) < 1e-9);
  assert.equal(info.holders.flag, 'spread'); assert.equal(info.holderCount, 10166);
});
