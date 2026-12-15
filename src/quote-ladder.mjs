/**
 * Empirical Jupiter quote ladder. The headline number is measured, not modelled:
 * quote the full position once, then quote one chunk at each split size.
 * Split proceeds assume the chunk quote refreshes between chunks (liquidity
 * replenishes / price holds while the exit is spaced out). That assumption is
 * printed wherever the ladder is shown; it is why spacing across days matters
 * and why the ladder is a plan, not a guaranteed fill.
 */
export const LADDER_CHUNKS = [1, 2, 4, 8, 16];

export function quoteCostBps({ positionUsd, outUsd }) {
  if (!(positionUsd > 0) || !(outUsd >= 0)) throw new RangeError('positionUsd positive, outUsd non negative');
  return (1 - outUsd / positionUsd) * 10000;
}

/**
 * rows: [{ chunks, chunkUsd, outUsdPerChunk, routeLabels? }]
 * Returns each split with total proceeds, cost bps and saving against selling
 * in one trade now (chunks = 1 row required).
 */
export function analyseLadder({ positionUsd, rows }) {
  if (!(positionUsd > 0)) throw new RangeError('positionUsd must be positive');
  if (!Array.isArray(rows) || !rows.length) throw new RangeError('rows required');
  const splits = rows.map(r => {
    if (!Number.isInteger(r.chunks) || r.chunks < 1) throw new RangeError('chunks must be a positive integer');
    if (!(r.outUsdPerChunk >= 0)) throw new RangeError('outUsdPerChunk must be non negative');
    const totalOutUsd = r.outUsdPerChunk * r.chunks;
    return {
      chunks: r.chunks,
      chunkUsd: positionUsd / r.chunks,
      outUsdPerChunk: r.outUsdPerChunk,
      totalOutUsd,
      costUsd: positionUsd - totalOutUsd,
      costBps: quoteCostBps({ positionUsd, outUsd: totalOutUsd }),
      routeLabels: r.routeLabels ?? [],
      priceImpactBps: r.priceImpactBps ?? null,
    };
  }).sort((a, b) => a.chunks - b.chunks);
  const single = splits.find(s => s.chunks === 1);
  if (!single) throw new RangeError('ladder needs the single trade quote (chunks 1)');
  for (const s of splits) {
    s.savingUsdVsSingle = s.totalOutUsd - single.totalOutUsd;
    s.savingBpsVsSingle = single.costBps - s.costBps;
  }
  const best = [...splits].sort((a, b) => b.totalOutUsd - a.totalOutUsd)[0];
  return {
    positionUsd, splits, single, best,
    assumption: 'split proceeds assume the chunk quote refreshes between chunks; spacing the exit across time is what makes that plausible, price movement can erase it',
  };
}

/**
 * Turn the best split into a dated multi day schedule and check it against
 * daily volume participation. Fail closed when the window cannot absorb it.
 */
export function ladderSchedule({ ladder, days, totalDailyVolumeUsd, participationRate = 0.1 }) {
  if (!Number.isInteger(days) || days < 1) throw new RangeError('days must be a positive integer');
  if (!(participationRate > 0 && participationRate <= 1)) throw new RangeError('participationRate must be in (0,1]');
  const chunks = ladder.best.chunks;
  const perDay = [];
  let remaining = chunks;
  for (let day = 1; day <= days; day++) {
    const n = Math.ceil(remaining / (days - day + 1));
    remaining -= n;
    perDay.push({ day, chunks: n, usd: n * ladder.best.chunkUsd });
  }
  const dailyCapacityUsd = (totalDailyVolumeUsd ?? 0) * participationRate;
  const maxDayUsd = Math.max(...perDay.map(d => d.usd));
  return {
    chunks, days, perDay, dailyCapacityUsd,
    fitsVolume: dailyCapacityUsd > 0 && maxDayUsd <= dailyCapacityUsd + 1e-9,
    utilisation: dailyCapacityUsd > 0 ? maxDayUsd / dailyCapacityUsd : null,
    verdict: dailyCapacityUsd <= 0 ? 'NO MEASURED VOLUME'
      : maxDayUsd <= dailyCapacityUsd ? 'FITS WINDOW' : 'EXCEEDS DAILY VOLUME SHARE',
  };
}
