const finitePositive = (value, name) => {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be positive`);
  return value;
};
const finiteNonNegative = (value, name) => {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`${name} must be non negative`);
  return value;
};

/**
 * Constant product estimate. reserveUsd is total pool reserve. For a balanced
 * pool the quote side is reserveUsd / 2. Selling positionUsd of base value
 * receives quoteReserve * x / (quoteReserve + x), before pool fee.
 * Concentrated liquidity can differ materially, so callers must label this
 * an estimate and expose reserveShare and fee assumptions.
 */
export function estimateSingleExit({ positionUsd, reserveUsd, feeBps = 25, reserveShare = 0.5 }) {
  finitePositive(positionUsd, 'positionUsd');
  finitePositive(reserveUsd, 'reserveUsd');
  finiteNonNegative(feeBps, 'feeBps');
  if (!(reserveShare > 0 && reserveShare < 1)) throw new RangeError('reserveShare must be between 0 and 1');
  if (feeBps >= 10000) throw new RangeError('feeBps must be below 10000');
  const quoteReserveUsd = reserveUsd * reserveShare;
  const grossProceedsUsd = quoteReserveUsd * positionUsd / (quoteReserveUsd + positionUsd);
  const feeUsd = grossProceedsUsd * feeBps / 10000;
  const proceedsUsd = grossProceedsUsd - feeUsd;
  const costUsd = positionUsd - proceedsUsd;
  return {
    positionUsd, reserveUsd, quoteReserveUsd, feeBps, reserveShare,
    grossProceedsUsd, feeUsd, proceedsUsd, costUsd,
    costBps: costUsd / positionUsd * 10000,
    priceImpactBps: (1 - grossProceedsUsd / positionUsd) * 10000,
    positionToReserve: positionUsd / reserveUsd,
  };
}

export function maxPositionForCost({ reserveUsd, maxCostBps, feeBps = 25, reserveShare = 0.5 }) {
  finitePositive(reserveUsd, 'reserveUsd');
  finitePositive(maxCostBps, 'maxCostBps');
  finiteNonNegative(feeBps, 'feeBps');
  if (maxCostBps <= feeBps) return 0;
  if (maxCostBps >= 10000) throw new RangeError('maxCostBps must be below 10000');
  const retained = 1 - maxCostBps / 10000;
  const afterFee = 1 - feeBps / 10000;
  const quoteReserveUsd = reserveUsd * reserveShare;
  // retained = afterFee * q / (q + x)
  return quoteReserveUsd * (afterFee / retained - 1);
}

export function exitDays({ positionUsd, dailyVolumeUsd, participationRate = 0.1 }) {
  finitePositive(positionUsd, 'positionUsd');
  finitePositive(dailyVolumeUsd, 'dailyVolumeUsd');
  if (!(participationRate > 0 && participationRate <= 1)) throw new RangeError('participationRate must be in (0,1]');
  const dailyCapacityUsd = dailyVolumeUsd * participationRate;
  return { dailyCapacityUsd, exactDays: positionUsd / dailyCapacityUsd, wholeDays: Math.ceil(positionUsd / dailyCapacityUsd) };
}

export function candleStats(candles) {
  if (!Array.isArray(candles) || candles.length === 0) throw new RangeError('candles required');
  const clean = candles.filter(c => [c.open,c.high,c.low,c.close,c.volume].every(Number.isFinite) && c.close > 0 && c.volume >= 0)
    .sort((a,b) => a.timestamp - b.timestamp);
  if (!clean.length) throw new RangeError('no valid candles');
  let peak = clean[0].close, maxDrawdown = 0;
  const returns = [], volumes = [];
  for (let i = 0; i < clean.length; i++) {
    peak = Math.max(peak, clean[i].close);
    maxDrawdown = Math.max(maxDrawdown, 1 - clean[i].close / peak);
    volumes.push(clean[i].volume);
    if (i && clean[i-1].close > 0) returns.push(Math.log(clean[i].close / clean[i-1].close));
  }
  const sortedVolumes = [...volumes].sort((a,b)=>a-b);
  const median = sortedVolumes.length % 2
    ? sortedVolumes[(sortedVolumes.length-1)/2]
    : (sortedVolumes[sortedVolumes.length/2-1] + sortedVolumes[sortedVolumes.length/2]) / 2;
  const meanReturn = returns.length ? returns.reduce((a,b)=>a+b,0)/returns.length : 0;
  const variance = returns.length > 1
    ? returns.reduce((sum,r)=>sum+(r-meanReturn)**2,0)/(returns.length-1) : 0;
  return {
    observations: clean.length,
    firstTimestamp: clean[0].timestamp,
    lastTimestamp: clean.at(-1).timestamp,
    medianVolumeUsd: median,
    meanVolumeUsd: volumes.reduce((a,b)=>a+b,0)/volumes.length,
    zeroVolumeShare: volumes.filter(v=>v===0).length/volumes.length,
    maxDrawdown,
    realisedVolatilityPerCandle: Math.sqrt(variance),
    totalReturn: clean.at(-1).close / clean[0].close - 1,
  };
}

/**
 * Greedy marginal allocation across venues. Each small chunk goes to the pool
 * with the lowest incremental cost for that chunk, subject to a per pool cap
 * based on daily volume participation and days. This is the differentiator:
 * a position is routed across pools and time, not scored in one pool.
 */
export function allocateExit({ positionUsd, pools, days = 1, participationRate = 0.1, chunks = 200, ignoreVolumeCaps = false }) {
  finitePositive(positionUsd, 'positionUsd');
  if (!Array.isArray(pools) || !pools.length) throw new RangeError('pools required');
  if (!Number.isInteger(chunks) || chunks < 1 || chunks > 10000) throw new RangeError('chunks invalid');
  finitePositive(days, 'days');
  if (!(participationRate > 0 && participationRate <= 1)) throw new RangeError('participationRate must be in (0,1]');
  const state = pools.map(pool => {
    finitePositive(pool.reserveUsd, 'pool.reserveUsd');
    finiteNonNegative(pool.dailyVolumeUsd ?? 0, 'pool.dailyVolumeUsd');
    // Zero daily volume means zero cap, never uncapped: a dead deep pool must not absorb the exit.
    const volumeCapUsd = ignoreVolumeCaps ? Infinity : (pool.dailyVolumeUsd ?? 0) * participationRate * days;
    return { ...pool, allocatedUsd: 0, volumeCapUsd };
  });
  const chunkUsd = positionUsd / chunks;
  let unallocatedUsd = 0;
  for (let i = 0; i < chunks; i++) {
    let best = null;
    for (const pool of state) {
      if (pool.allocatedUsd + chunkUsd > pool.volumeCapUsd + 1e-9) continue;
      const before = pool.allocatedUsd ? estimateSingleExit({positionUsd:pool.allocatedUsd,reserveUsd:pool.reserveUsd,feeBps:pool.feeBps??25,reserveShare:pool.reserveShare??0.5}).costUsd : 0;
      const after = estimateSingleExit({positionUsd:pool.allocatedUsd+chunkUsd,reserveUsd:pool.reserveUsd,feeBps:pool.feeBps??25,reserveShare:pool.reserveShare??0.5}).costUsd;
      const marginalCostUsd = after - before;
      if (!best || marginalCostUsd < best.marginalCostUsd) best = { pool, marginalCostUsd };
    }
    if (!best) { unallocatedUsd += chunkUsd; continue; }
    best.pool.allocatedUsd += chunkUsd;
  }
  const allocations = state.filter(p=>p.allocatedUsd>0).map(pool => ({
    id: pool.id, name: pool.name, allocatedUsd: pool.allocatedUsd,
    share: pool.allocatedUsd / positionUsd,
    volumeCapUsd: pool.volumeCapUsd === Infinity ? null : pool.volumeCapUsd, dailyVolumeUsd: pool.dailyVolumeUsd ?? 0, reserveUsd: pool.reserveUsd,
    estimate: estimateSingleExit({positionUsd:pool.allocatedUsd,reserveUsd:pool.reserveUsd,feeBps:pool.feeBps??25,reserveShare:pool.reserveShare??0.5}),
  })).sort((a,b)=>b.allocatedUsd-a.allocatedUsd);
  const allocatedUsd = allocations.reduce((s,a)=>s+a.allocatedUsd,0);
  const proceedsUsd = allocations.reduce((s,a)=>s+a.estimate.proceedsUsd,0);
  const costUsd = allocatedUsd - proceedsUsd;
  return {
    positionUsd, allocatedUsd, unallocatedUsd, proceedsUsd, costUsd,
    costBpsOnAllocated: allocatedUsd ? costUsd/allocatedUsd*10000 : null,
    complete: unallocatedUsd < 1e-6,
    allocations,
    assumptions: { days, participationRate, chunks, ignoreVolumeCaps, model: 'constant product estimate, quote reserve share per pool' },
  };
}

export function stressPool(pool, { reserveHaircut = 0.5, volumeHaircut = 0.5 } = {}) {
  for (const [name,value] of [['reserveHaircut',reserveHaircut],['volumeHaircut',volumeHaircut]]) {
    if (!(value >= 0 && value < 1)) throw new RangeError(`${name} must be in [0,1)`);
  }
  return { ...pool, reserveUsd: pool.reserveUsd*(1-reserveHaircut), dailyVolumeUsd: (pool.dailyVolumeUsd??0)*(1-volumeHaircut), stressed:true, reserveHaircut, volumeHaircut };
}

export function buildExitPlan({ positionUsd, pools, days = 3, participationRate = 0.1 }) {
  const base = allocateExit({positionUsd,pools,days,participationRate});
  const stressed = allocateExit({positionUsd,pools:pools.map(p=>stressPool(p)),days,participationRate});
  const deepest = [...pools].sort((a,b)=>b.reserveUsd-a.reserveUsd)[0];
  const singlePool = estimateSingleExit({positionUsd,reserveUsd:deepest.reserveUsd,feeBps:deepest.feeBps??25,reserveShare:deepest.reserveShare??0.5});
  return {
    base, stressed, singlePoolBaseline: { id:deepest.id, name:deepest.name, estimate:singlePool },
    routingSavingUsd: singlePool.costUsd - base.costUsd,
    verdict: !base.complete ? 'NOT EXITABLE IN WINDOW'
      : base.costBpsOnAllocated <= 100 ? 'EXITABLE'
      : base.costBpsOnAllocated <= 300 ? 'EXIT WITH CARE' : 'EXPENSIVE EXIT',
  };
}

/** Split each pool allocation evenly across the window: the day by day plan. */
export function exitSchedule(plan, days) {
  finitePositive(days, 'days');
  const rows = [];
  for (let day = 1; day <= days; day++) {
    const slices = plan.base.allocations.map(a => ({ name: a.name, usd: a.allocatedUsd / days }));
    rows.push({ day, slices, totalUsd: slices.reduce((s, x) => s + x.usd, 0) });
  }
  return rows;
}

/** Cost sensitivity to the two visible assumptions: pool fee and quote reserve share. */
export function sensitivity({ positionUsd, pools, days = 3, participationRate = 0.1 }) {
  const run = patch => allocateExit({ positionUsd, pools: pools.map(p => ({ ...p, ...patch })), days, participationRate });
  return {
    fee5: run({ feeBps: 5 }).costBpsOnAllocated,
    fee25: run({ feeBps: 25 }).costBpsOnAllocated,
    fee100: run({ feeBps: 100 }).costBpsOnAllocated,
    share25: run({ reserveShare: 0.25 }).costBpsOnAllocated,
    share50: run({ reserveShare: 0.5 }).costBpsOnAllocated,
  };
}

/** Volume far above reserve is a wash trading smell; flag, never silently trust the cap it creates. */
export function volumeSanity(pool) {
  const ratio = pool.reserveUsd > 0 ? (pool.dailyVolumeUsd ?? 0) / pool.reserveUsd : null;
  return { volumeToReserve: ratio, flag: ratio === null ? 'unknown' : ratio > 3 ? 'churn risk' : ratio > 1 ? 'hot' : 'normal' };
}
