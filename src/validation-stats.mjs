/** Scoring for the preregistered validation. Same code grades model and naive. */
export const PASS_BAND = { floorBps: 100, relative: 0.5 };
export const withinBand = (predictedBps, actualBps, band = PASS_BAND) =>
  Math.abs(predictedBps - actualBps) <= Math.max(band.floorBps, band.relative * Math.abs(actualBps));

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export function scorePredictions(rows, key) {
  const usable = rows.filter(r => Number.isFinite(r[key]) && Number.isFinite(r.actualCostBps));
  if (!usable.length) return { n: 0 };
  const errors = usable.map(r => Math.abs(r[key] - r.actualCostBps));
  const signed = usable.map(r => r[key] - r.actualCostBps);
  return {
    n: usable.length,
    medianAbsErrorBps: median(errors),
    meanAbsErrorBps: errors.reduce((s, v) => s + v, 0) / errors.length,
    medianSignedErrorBps: median(signed),
    withinBand: usable.filter(r => withinBand(r[key], r.actualCostBps)).length,
    withinBandShare: usable.filter(r => withinBand(r[key], r.actualCostBps)).length / usable.length,
  };
}

export function validationVerdict(rows) {
  const model = scorePredictions(rows, 'modelCostBps');
  const naive = scorePredictions(rows, 'naiveCostBps');
  const deepest = scorePredictions(rows, 'deepestCostBps');
  const beatsNaive = model.n > 0 && model.medianAbsErrorBps < naive.medianAbsErrorBps
    && model.withinBandShare > naive.withinBandShare;
  return {
    model, naive, deepest, beatsNaive,
    verdict: beatsNaive ? 'MODEL BEATS NAIVE' : 'STOP: MODEL NO BETTER THAN NAIVE',
  };
}

export function liquidityBand(totalReserveUsd) {
  if (totalReserveUsd < 50000) return 'under 50k';
  if (totalReserveUsd < 250000) return '50k to 250k';
  if (totalReserveUsd < 1000000) return '250k to 1m';
  return 'over 1m';
}
