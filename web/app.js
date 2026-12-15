import { buildExitPlan, allocateExit, estimateSingleExit, exitSchedule, sensitivity, volumeSanity } from '../src/exit-maths.mjs';
import { analyseLadder, ladderSchedule, LADDER_CHUNKS } from '../src/quote-ladder.mjs';
import { mintChecks, walletBalances, isSolanaAddress, USDC_MINT } from '../src/solana.mjs';
import { collectTokenPools, normaliseTokenInfo } from '../src/coingecko.mjs';

const PRESETS = {
  TWO: '7jHGjfwer6d7eMjvPuHJdxpRxsQk7TDZ7BxVyHEFpump',
  Punch: 'NV2RYH954cTJ3ckFUpvfqaQXU4ARqqDH3562nFSpump',
  snowball: 'Gbu7JAKhTVtGyRryg8cYPiKNhonXpUqbrZuCDjfUpump',
  ETCHY: 'GM8EysYT8NRSsoULdeYShbRsUdhoUoiB9EN4eW3YETCH',
};
const $ = id => document.getElementById(id);
const money = v => v == null || !Number.isFinite(v) ? '—' : '$' + Math.round(v).toLocaleString('en-US');
const moneySigned = v => v == null || !Number.isFinite(v) ? '—' : (v < 0 ? '−$' + Math.round(-v).toLocaleString('en-US') : money(v));
const bps = v => v == null || !Number.isFinite(v) ? '—' : Math.round(v).toLocaleString('en-US') + ' bps';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let pools = [], symbol = 'TWO', snapshot = null, evidenceRun = null, tokenPriceUsd = null, tokenDecimals = 6, lastLadder = null, lastPlan = null;

function countUp(el, value, fmt) {
  const start = performance.now(), from = el._v || 0; el._v = value;
  const step = t => { const k = Math.min(1, (t - start) / 700); el.textContent = fmt(from + (value - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

async function loadSnapshot() {
  if (!snapshot) snapshot = await (await fetch('../evidence/live-pools.json')).json();
  return snapshot;
}
async function loadEvidenceRun() {
  if (!evidenceRun) evidenceRun = await (await fetch('../evidence/live-run.json')).json().catch(() => null);
  return evidenceRun;
}

async function fetchPools(mint) {
  return collectTokenPools(async page => {
    const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools?page=${page}`, { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('CoinGecko GeckoTerminal HTTP ' + r.status);
    return r.json();
  }, mint);
}
async function fetchTokenInfo(mint) {
  const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/info`, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error('CoinGecko token info HTTP ' + r.status);
  return normaliseTokenInfo(await r.json());
}
async function loadPools() {
  const mint = $('mint').value.trim();
  $('liveNote').textContent = 'Fetching live Solana pools from CoinGecko data…';
  try {
    pools = await fetchPools(mint);
    if (!pools.length) throw new Error('no pools above dust floor');
    const deepest = [...pools].sort((a, b) => b.reserveUsd - a.reserveUsd)[0];
    tokenPriceUsd = deepest.priceUsd ?? deepest.tokenPriceUsd;
    $('srcNote').textContent = 'live pools · ' + new Date().toLocaleTimeString();
    $('liveNote').textContent = `Live: ${pools.length} ${symbol} pools from CoinGecko GeckoTerminal API just now, every pool the API returns above the 100 dollar dust floor, all pages. Fee assumed 25 bps where the pool does not report one.`;
  } catch (e) {
    const snap = await loadSnapshot().catch(() => null);
    const entry = snap?.tokens?.[symbol];
    if (!entry) { $('liveNote').textContent = `Live fetch unavailable (${e.message}) and no snapshot for ${symbol}. Refresh to retry.`; return; }
    pools = entry.pools; tokenPriceUsd = entry.priceUsd ?? null; tokenDecimals = entry.decimals ?? 6;
    $('srcNote').textContent = 'demo snapshot · ' + snap.fetchedAt.slice(0, 16).replace('T', ' ') + ' UTC';
    $('liveNote').textContent = `Live fetch unavailable (${e.message}), showing labelled demo snapshot of real pools fetched ${snap.fetchedAt.slice(0, 10)}. Refresh to retry live.`;
  }
  render();
  runChecks(mint);
}

function inputs() {
  return { positionUsd: Number($('position').value), days: Number($('days').value), participationRate: Number($('part').value) / 100 };
}

function render() {
  if (!pools.length) return;
  const { positionUsd, days, participationRate } = inputs();
  $('posOut').textContent = money(positionUsd);
  $('daysOut').textContent = days + (days === 1 ? ' day' : ' days');
  $('partOut').textContent = $('part').value + '%';
  const plan = buildExitPlan({ positionUsd, pools, days, participationRate });
  lastPlan = plan;
  $('verdict').textContent = plan.base.complete
    ? `${symbol} exit: ${plan.verdict.toLowerCase()} across ${plan.base.allocations.length} pools`
    : `${symbol} exit does not fit this window`;
  $('cost').textContent = `${money(plan.base.costUsd)} · ${bps(plan.base.costBpsOnAllocated)}`;
  $('allocPct').textContent = Math.round(plan.base.allocatedUsd / positionUsd * 100) + '%';
  $('allocs').innerHTML = plan.base.allocations.map(a => `
    <div class="alloc"><div class="allocHead"><span>${esc(a.name)}</span><span>${money(a.allocatedUsd)} · ${Math.round(a.share * 100)}% · cost ${bps(a.estimate.costBps)}</span></div>
    <div class="bar"><i data-w="${Math.max(2, a.share * 100)}"></i></div></div>`).join('');
  requestAnimationFrame(() => document.querySelectorAll('.bar i').forEach(i => i.style.width = i.dataset.w + '%'));
  $('unalloc').textContent = plan.base.complete ? '' :
    `${money(plan.base.unallocatedUsd)} cannot exit inside ${days} days at ${$('part').value}% of daily volume. Extend the window or raise participation.`;
  const rows = exitSchedule(plan, days);
  $('schedule').innerHTML = '<h3>Day by day model schedule</h3>' + rows.map(r => `<div class="allocHead"><span>Day ${r.day}</span><span>${money(r.totalUsd)} across ${r.slices.length} pools</span></div>`).join('')
    + `<p class="note">Stressed model cost, reserves and volume halved: ${plan.stressed.complete ? money(plan.stressed.costUsd) + ' · ' + bps(plan.stressed.costBpsOnAllocated) : 'incomplete under stress'}.</p>`;
  const sens = sensitivity({ positionUsd, pools, days, participationRate });
  $('sensitivity').textContent = `Sensitivity: fee 5/25/100 bps gives ${bps(sens.fee5)} / ${bps(sens.fee25)} / ${bps(sens.fee100)}; quote reserve share 25% instead of 50% gives ${bps(sens.share25)}.`;
  $('exportPlan').onclick = () => {
    const blob = new Blob([JSON.stringify({ symbol, mint: $('mint').value.trim(), positionUsd, days, participationRate, verdict: plan.verdict, ladder: lastLadder, schedule: rows, allocations: plan.base.allocations, generatedAt: new Date().toISOString() }, null, 1)], { type: 'application/json' });
    const aEl = document.createElement('a'); aEl.href = URL.createObjectURL(blob); aEl.download = 'lowtide-plan.json'; aEl.click();
  };
  const byId = Object.fromEntries(plan.base.allocations.map(a => [a.id, a]));
  $('poolRows').innerHTML = [...pools].sort((a, b) => b.reserveUsd - a.reserveUsd).map(p => { const a = byId[p.id]; return `<tr><td>${esc(p.name)}</td><td>${money(p.reserveUsd)}</td><td>${money(p.dailyVolumeUsd)}</td><td>${(p.priceChange24h ?? 0).toFixed(1)}%</td><td>${money(p.dailyVolumeUsd * participationRate * days)}</td><td>${a ? money(a.allocatedUsd) : '—'}</td><td>${a ? bps(a.estimate.costBps) : '—'}</td><td>${volumeSanity(p).flag}</td></tr>`; }).join('');
  const tick = pools.map(p => `${esc(p.name)} reserve ${money(p.reserveUsd)} · 24h vol ${money(p.dailyVolumeUsd)} · ${(p.priceChange24h ?? 0).toFixed(1)}%`).join(' &nbsp;◆&nbsp; ');
  $('tickerTrack').innerHTML = tick + ' &nbsp;◆&nbsp; ' + tick;
  drawCurve(positionUsd, days, participationRate);
  runLadder(positionUsd, days, participationRate);
}

let ladderSeq = 0;
async function jupiterQuote(mint, amountRaw) {
  const r = await fetch(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${mint}&outputMint=${USDC_MINT}&amount=${amountRaw}&slippageBps=300`);
  if (!r.ok) throw new Error('Jupiter HTTP ' + r.status);
  return r.json();
}

async function runLadder(positionUsd, days, participationRate) {
  const seq = ++ladderSeq, mint = $('mint').value.trim();
  if (!(tokenPriceUsd > 0)) { $('ladderNote').textContent = 'No token price, ladder unavailable.'; return; }
  $('ladderRows').innerHTML = '<tr><td colspan="6">Quoting Jupiter ladder…</td></tr>';
  try {
    const checks = await mintChecks(mint, { skipHolders: true }).catch(() => null);
    if (checks) tokenDecimals = checks.decimals;
    const rows = [];
    for (const chunks of LADDER_CHUNKS) {
      const chunkUsd = positionUsd / chunks;
      const amountRaw = Math.max(1, Math.floor(chunkUsd / tokenPriceUsd * 10 ** tokenDecimals));
      const q = await jupiterQuote(mint, amountRaw);
      rows.push({
        chunks, outUsdPerChunk: Number(q.outAmount) / 1e6,
        priceImpactBps: Number(q.priceImpactPct) * 10000,
        routeLabels: [...new Set((q.routePlan || []).map(x => x.swapInfo?.label).filter(Boolean))],
      });
    }
    if (seq !== ladderSeq) return;
    const ladder = analyseLadder({ positionUsd, rows });
    lastLadder = ladder;
    countUp($('saving'), ladder.best.savingUsdVsSingle, moneySigned);
    $('singleCost').textContent = `${money(ladder.single.costUsd)} · ${bps(ladder.single.costBps)}`;
    $('ladderRows').innerHTML = ladder.splits.map(s => `<tr${s.chunks === ladder.best.chunks ? ' class="bestRow"' : ''}>
      <td>${s.chunks === 1 ? 'Single trade now' : s.chunks + ' chunks spaced out'}</td><td>${money(s.chunkUsd)}</td>
      <td>${money(s.totalOutUsd)}</td><td>${moneySigned(s.costUsd)} · ${bps(s.costBps)}</td>
      <td>${s.chunks === 1 ? 'baseline' : moneySigned(s.savingUsdVsSingle) + ' · ' + bps(s.savingBpsVsSingle)}</td>
      <td>${esc(s.routeLabels.join(', ') || 'aggregated')}</td></tr>`).join('');
    const totalDailyVolumeUsd = pools.reduce((sum, p) => sum + (p.dailyVolumeUsd || 0), 0);
    const schedule = ladderSchedule({ ladder, days, totalDailyVolumeUsd, participationRate });
    $('ladderNote').textContent = `Best measured shape: ${ladder.best.chunks} chunks, saving ${moneySigned(ladder.best.savingUsdVsSingle)} against one trade now. ` +
      `Spread over ${days} days that is ${schedule.perDay.map(d => 'day ' + d.day + ' ' + money(d.usd)).join(', ')}. ` +
      `Volume check: ${schedule.verdict.toLowerCase()} at ${Math.round(participationRate * 100)}% of measured daily volume ${money(totalDailyVolumeUsd)}. ` +
      'Split proceeds assume the chunk quote refreshes between chunks.';
  } catch (e) {
    if (seq !== ladderSeq) return;
    const evidence = await loadEvidenceRun();
    const run = evidence?.runs?.[symbol];
    if (run?.ladder?.splits) {
      const ladder = run.ladder; lastLadder = ladder;
      countUp($('saving'), ladder.best.savingUsdVsSingle, moneySigned);
      $('singleCost').textContent = `${money(ladder.single.costUsd)} · ${bps(ladder.single.costBps)}`;
      $('ladderRows').innerHTML = ladder.splits.map(s => `<tr${s.chunks === ladder.best.chunks ? ' class="bestRow"' : ''}>
        <td>${s.chunks === 1 ? 'Single trade now' : s.chunks + ' chunks spaced out'}</td><td>${money(s.chunkUsd)}</td>
        <td>${money(s.totalOutUsd)}</td><td>${moneySigned(s.costUsd)} · ${bps(s.costBps)}</td>
        <td>${s.chunks === 1 ? 'baseline' : moneySigned(s.savingUsdVsSingle) + ' · ' + bps(s.savingBpsVsSingle)}</td>
        <td>${esc(s.routeLabels.join(', ') || 'aggregated')}</td></tr>`).join('');
      $('ladderNote').textContent = `Live Jupiter fetch unavailable here, showing labelled evidence ladder for ${symbol} at ${money(run.positionUsd)} fetched ${evidence.fetchedAt.slice(0, 10)} (${evidence.source}). Refresh in a normal browser for live quotes at your slider position. Split proceeds assume the chunk quote refreshes between chunks.`;
      return;
    }
    lastLadder = null;
    $('singleCost').textContent = '—'; $('saving').textContent = '—';
    $('ladderRows').innerHTML = `<tr><td colspan="6">Jupiter ladder unavailable (${esc(e.message)}). Model estimate stands alone, labelled as such.</td></tr>`;
    $('ladderNote').textContent = 'No measured quote, no headline saving claimed.';
  }
}

let checksSeq = 0;
async function runChecks(mint) {
  const seq = ++checksSeq;
  if (!isSolanaAddress(mint)) { $('checksOut').textContent = 'Mint address invalid, checks skipped.'; return; }
  const info = await fetchTokenInfo(mint).catch(() => null);
  const rpc = await mintChecks(mint, { skipHolders: Boolean(info?.holders), holderAttempts: 1 }).catch(e => ({ error: e.message }));
  if (seq !== checksSeq) return;
  const holders = info?.holders ?? rpc.holders ?? null;
  const holderText = holders
    ? `top 10 holders ${(holders.top10Share * 100).toFixed(1)}% of supply (${holders.flag}, ${info?.holders ? 'CoinGecko token info' : 'Solana RPC'}${info?.holderCount ? `, ${info.holderCount.toLocaleString('en-US')} holders` : ''}).`
    : 'holder concentration unavailable from CoinGecko token info and Solana RPC right now.';
  if (!rpc.error) {
    tokenDecimals = rpc.decimals;
    $('checksOut').textContent = `Checks: mint authority ${rpc.mintAuthorityPresent ? 'PRESENT, supply can grow' : 'renounced'} and freeze authority ${rpc.freezeAuthorityPresent ? 'PRESENT, balances can be frozen' : 'none'} by Solana RPC, decimals ${rpc.decimals}, ` + holderText;
    return;
  }
  const evidence = await loadEvidenceRun();
  const c = evidence?.runs?.[symbol]?.checks;
  const evHolders = evidence?.runs?.[symbol]?.holderInfo?.holders ?? c?.holders ?? null;
  if (c && !c.error) {
    $('checksOut').textContent = `Checks, evidence snapshot ${evidence.fetchedAt.slice(0, 10)}: mint authority ${c.mintAuthorityPresent ? 'PRESENT, supply can grow' : 'renounced'}, freeze authority ${c.freezeAuthorityPresent ? 'PRESENT, balances can be frozen' : 'none'}, decimals ${c.decimals}, ` +
      (evHolders ? `top 10 holders ${(evHolders.top10Share * 100).toFixed(1)}% of supply (${evHolders.flag}, CoinGecko token info).` : holderText);
  } else if (info) {
    $('checksOut').textContent = `CoinGecko token info checks: mint authority ${info.mintAuthority}, freeze authority ${info.freezeAuthority}, decimals ${info.decimals}, ` + holderText;
  } else {
    $('checksOut').textContent = `Mint, freeze and holder checks unavailable (${rpc.error}).`;
  }
}
function drawCurve(positionUsd, days, participationRate) {
  const c = $('curve'), ctx = c.getContext('2d'), W = c.width, H = c.height, pad = 56;
  ctx.clearRect(0, 0, W, H);
  const deepest = [...pools].sort((a, b) => b.reserveUsd - a.reserveUsd)[0];
  const maxX = positionUsd * 2, pts = [];
  for (let i = 1; i <= 24; i++) {
    const x = maxX * i / 24;
    const single = estimateSingleExit({ positionUsd: x, reserveUsd: deepest.reserveUsd, feeBps: 25 }).costBps;
    const routed = allocateExit({ positionUsd: x, pools, days, participationRate, chunks: 100 });
    pts.push({ x, single, routed: routed.complete ? routed.costBpsOnAllocated : null });
  }
  const maxY = Math.max(...pts.map(p => p.single)) * 1.1;
  const X = x => pad + (W - pad - 16) * x / maxX, Y = y => H - 40 - (H - 80) * y / maxY;
  ctx.strokeStyle = '#dbe7ed'; ctx.fillStyle = '#5a7182'; ctx.font = '13px Inter,system-ui';
  for (let g = 0; g <= 4; g++) { const y = maxY * g / 4; ctx.beginPath(); ctx.moveTo(pad, Y(y)); ctx.lineTo(W - 16, Y(y)); ctx.stroke(); ctx.fillText(Math.round(y) + '', 8, Y(y) + 4); }
  ctx.fillText('model cost bps', 8, 22); ctx.fillText('position ' + money(maxX), W - 150, H - 12);
  const line = (key, colour) => { ctx.strokeStyle = colour; ctx.lineWidth = 3.5; ctx.beginPath(); let started = false;
    for (const p of pts) { if (p[key] == null) continue; const px = X(p.x), py = Y(p[key]); started ? ctx.lineTo(px, py) : ctx.moveTo(px, py); started = true; } ctx.stroke(); };
  line('single', '#e0653a'); line('routed', '#0e7d8c');
  ctx.strokeStyle = '#10222e'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(X(positionUsd), 30); ctx.lineTo(X(positionUsd), H - 40); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#10222e'; ctx.fillText('your position', X(positionUsd) + 8, 44);
}

(function tide() {
  const c = $('tide'), ctx = c.getContext('2d'); let t = 0;
  const draw = () => { c.width = c.clientWidth; c.height = c.clientHeight; ctx.clearRect(0, 0, c.width, c.height);
    for (let layer = 0; layer < 3; layer++) { ctx.beginPath(); ctx.fillStyle = `rgba(57,208,196,${0.10 + layer * 0.07})`;
      for (let x = 0; x <= c.width; x += 8) { const y = c.height * (0.55 + layer * 0.14) + Math.sin(x / 140 + t + layer) * 16 + Math.sin(x / 47 - t * 1.7) * 5; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.lineTo(c.width, c.height); ctx.lineTo(0, c.height); ctx.fill(); }
    t += 0.012; requestAnimationFrame(draw); };
  draw();
})();

async function loadValidation() {
  try {
    const v = await (await fetch('../evidence/validation.json')).json();
    const m = v.verdict.model, n = v.verdict.naive;
    $('validationOut').textContent = `Preregistered run ${v.startedAt.slice(0, 10)}: ${v.positions} long tail positions across ${v.tokensCompleted} tokens graded against live Jupiter quotes. ` +
      `Model median absolute error ${Math.round(m.medianAbsErrorBps)} bps, within band ${Math.round(m.withinBandShare * 100)} percent. ` +
      `Naive flat 25 bps median error ${Math.round(n.medianAbsErrorBps)} bps, within band ${Math.round(n.withinBandShare * 100)} percent. ` +
      `Verdict ${v.verdict.verdict}. Honest secondary baseline: deepest pool alone scored better, median error ${Math.round(v.verdict.deepest.medianAbsErrorBps)} bps and within band ${Math.round(v.verdict.deepest.withinBandShare * 100)} percent, so the routed model is a volume capped planning bound and the measured ladder is the headline. Failures and worst errors published in docs/validation-results.md. Source: ${v.sourceLabel}.`;
  } catch {
    $('validationOut').textContent = 'Validation summary unavailable in this view; see docs/validation-results.md in the repo.';
  }
}

$('walletLoad').onclick = async () => {
  const wallet = $('walletInput').value.trim();
  if (!isSolanaAddress(wallet)) { $('walletOut').textContent = 'Wallet address invalid.'; return; }
  $('walletOut').textContent = 'Reading wallet balances by Solana RPC…';
  try {
    const balances = (await walletBalances(wallet)).slice(0, 12);
    if (!balances.length) { $('walletOut').textContent = 'No token balances found for that wallet.'; return; }
    $('walletOut').innerHTML = '<p class="note">Balances sorted by token units, not dollar value. Loading a balance prices it from CoinGecko pool data and sizes the planner.</p>' + balances.map((b, i) =>
      `<div class="allocHead"><span>${esc(b.mint.slice(0, 4))}…${esc(b.mint.slice(-4))}</span><span>${b.uiAmount.toLocaleString('en-US', { maximumFractionDigits: 4 })} token units, unpriced until loaded</span><button data-wallet="${i}">Plan exit</button></div>`).join('');
    document.querySelectorAll('[data-wallet]').forEach(btn => btn.onclick = () => {
      const b = balances[Number(btn.dataset.wallet)];
      symbol = b.mint.slice(0, 4) + '…';
      $('mint').value = b.mint;
      loadPools().then(() => {
        if (tokenPriceUsd > 0) {
          const usd = Math.min(100000, Math.max(250, Math.round(b.uiAmount * tokenPriceUsd / 250) * 250));
          $('position').value = usd; render();
        }
      });
    });
  } catch (e) {
    $('walletOut').textContent = `Wallet read unavailable (${e.message}).`;
  }
};

$('tokens').innerHTML = Object.keys(PRESETS).map(s => `<button data-s="${s}" class="${s === symbol ? 'on' : ''}">${s}</button>`).join('');
$('mint').value = PRESETS[symbol];
document.querySelectorAll('#tokens button').forEach(b => b.onclick = () => {
  symbol = b.dataset.s; $('mint').value = PRESETS[symbol];
  document.querySelectorAll('#tokens button').forEach(x => x.classList.toggle('on', x === b)); loadPools();
});
$('mint').addEventListener('change', () => { symbol = 'custom mint'; loadPools(); });
$('refresh').onclick = loadPools;
let renderTimer = null;
['position', 'days', 'part'].forEach(id => $(id).addEventListener('input', () => {
  clearTimeout(renderTimer); renderTimer = setTimeout(render, 350);
}));
loadPools();
loadValidation();
