import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseLadder, ladderSchedule, quoteCostBps } from '../src/quote-ladder.mjs';
import { parseMintAccount, holderConcentration, parseWalletBalances, isSolanaAddress } from '../src/solana.mjs';
import { withinBand, scorePredictions, validationVerdict, liquidityBand } from '../src/validation-stats.mjs';

test('ladder saving measured against single trade quote', () => {
  const l = analyseLadder({ positionUsd: 10000, rows: [
    { chunks: 1, outUsdPerChunk: 9400 }, { chunks: 4, outUsdPerChunk: 2425 }, { chunks: 16, outUsdPerChunk: 613 },
  ]});
  assert.ok(Math.abs(l.single.costBps - 600) < 1e-9);
  assert.equal(l.best.chunks, 16);
  assert.equal(l.best.totalOutUsd, 9808);
  assert.equal(l.best.savingUsdVsSingle, 408);
  assert.match(l.assumption, /refreshes/);
  assert.throws(() => analyseLadder({ positionUsd: 100, rows: [{ chunks: 2, outUsdPerChunk: 49 }] }), RangeError);
  assert.ok(Math.abs(quoteCostBps({ positionUsd: 1000, outUsd: 990 }) - 100) < 1e-9);
});
test('ladder schedule fail closed on volume', () => {
  const ladder = analyseLadder({ positionUsd: 8000, rows: [{ chunks: 1, outUsdPerChunk: 7000 }, { chunks: 8, outUsdPerChunk: 980 }] });
  const fits = ladderSchedule({ ladder, days: 4, totalDailyVolumeUsd: 50000, participationRate: 0.1 });
  assert.equal(fits.verdict, 'FITS WINDOW');
  assert.equal(fits.perDay.reduce((s, d) => s + d.usd, 0), 8000);
  const tight = ladderSchedule({ ladder, days: 1, totalDailyVolumeUsd: 50000, participationRate: 0.1 });
  assert.equal(tight.verdict, 'EXCEEDS DAILY VOLUME SHARE');
  assert.equal(ladderSchedule({ ladder, days: 4, totalDailyVolumeUsd: 0 }).verdict, 'NO MEASURED VOLUME');
});
test('mint account parser reads authorities decimals supply', () => {
  const buf = Buffer.alloc(82);
  buf.writeUInt32LE(1, 0); buf.writeBigUInt64LE(123456789n, 36); buf[44] = 6; buf[45] = 1; buf.writeUInt32LE(0, 46);
  const parsed = parseMintAccount(buf.toString('base64'));
  assert.deepEqual(parsed, { mintAuthorityPresent: true, supplyRaw: '123456789', decimals: 6, isInitialized: true, freezeAuthorityPresent: false });
  assert.throws(() => parseMintAccount(Buffer.alloc(10).toString('base64')), RangeError);
});
test('holder concentration and wallet balances', () => {
  const h = holderConcentration([{ amount: '400' }, { amount: '100' }, { amount: '50' }], '1000');
  assert.equal(h.top1Share, 0.4); assert.equal(h.top10Share, 0.55); assert.equal(h.flag, 'concentrated');
  const balances = parseWalletBalances([
    { account: { data: { parsed: { info: { mint: 'A'.repeat(40), tokenAmount: { uiAmount: 12.5, decimals: 6, amount: '12500000' } } } } } },
    { account: { data: { parsed: { info: { mint: 'B'.repeat(40), tokenAmount: { uiAmount: 0, decimals: 6, amount: '0' } } } } } },
  ]);
  assert.equal(balances.length, 1); assert.equal(balances[0].uiAmount, 12.5);
  assert.equal(isSolanaAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'), true);
  assert.equal(isSolanaAddress('not an address'), false);
});
test('validation scoring band naive verdict bands', () => {
  assert.equal(withinBand(400, 350), true);
  assert.equal(withinBand(400, 100), false);
  const rows = [
    { modelCostBps: 400, naiveCostBps: 25, deepestCostBps: 500, actualCostBps: 380 },
    { modelCostBps: 900, naiveCostBps: 25, deepestCostBps: 900, actualCostBps: 850 },
    { modelCostBps: 100, naiveCostBps: 25, deepestCostBps: 120, actualCostBps: 90 },
  ];
  const v = validationVerdict(rows);
  assert.equal(v.beatsNaive, true); assert.equal(v.model.withinBand, 3);
  assert.equal(scorePredictions(rows, 'naiveCostBps').withinBand, 1);
  assert.equal(liquidityBand(40000), 'under 50k');
  assert.equal(liquidityBand(2000000), 'over 1m');
  const bad = validationVerdict([{ modelCostBps: 900, naiveCostBps: 25, deepestCostBps: 900, actualCostBps: 30 }]);
  assert.equal(bad.verdict, 'STOP: MODEL NO BETTER THAN NAIVE');
});
