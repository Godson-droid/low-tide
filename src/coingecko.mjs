const HOSTS = {
  demo: { base: 'https://api.coingecko.com/api/v3/onchain', header: 'x-cg-demo-api-key' },
  pro: { base: 'https://pro-api.coingecko.com/api/v3/onchain', header: 'x-cg-pro-api-key' },
};

export class CoinGeckoClient {
  constructor({ apiKey = process.env.COINGECKO_API_KEY, apiType = process.env.COINGECKO_API_TYPE || 'demo', fetchImpl = fetch } = {}) {
    if (!HOSTS[apiType]) throw new RangeError('COINGECKO_API_TYPE must be demo or pro');
    this.apiKey = apiKey || null;
    this.apiType = apiType;
    this.fetchImpl = fetchImpl;
  }
  async get(path, params = {}) {
    const host = HOSTS[this.apiType];
    const url = new URL(host.base + path);
    for (const [key,value] of Object.entries(params)) if (value !== undefined && value !== null) url.searchParams.set(key,String(value));
    const headers = { accept: 'application/json' };
    if (this.apiKey) headers[host.header] = this.apiKey;
    const response = await this.fetchImpl(url, { headers });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(`CoinGecko ${response.status} for ${path}`);
      error.status = response.status;
      error.body = body;
      throw error;
    }
    return body;
  }
  searchPools(query) { return this.get('/search/pools', { query }); }
  pool(address) { return this.get(`/networks/solana/pools/${encodeURIComponent(address)}`, { include:'base_token,quote_token,dex' }); }
  tokenPools(tokenAddress, page = 1) { return this.get(`/networks/solana/tokens/${encodeURIComponent(tokenAddress)}/pools`, { page, include:'base_token,quote_token,dex' }); }
  tokenInfo(tokenAddress) { return this.get(`/networks/solana/tokens/${encodeURIComponent(tokenAddress)}/info`); }
  poolOhlcv(address, timeframe = 'day', limit = 90) {
    return this.get(`/networks/solana/pools/${encodeURIComponent(address)}/ohlcv/${timeframe}`, { aggregate:1, limit, currency:'usd' });
  }
}

const num = value => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function normalisePool(record, tokenMint = null) {
  const a = record?.attributes ?? {};
  const relMint = side => String(record?.relationships?.[side]?.data?.id ?? '').replace(/^solana_/, '');
  const tokenPriceUsd = num(a.token_price_usd) ??
    (tokenMint && relMint('quote_token') === tokenMint ? num(a.quote_token_price_usd) :
     tokenMint && relMint('base_token') === tokenMint ? num(a.base_token_price_usd) : num(a.base_token_price_usd));
  return {
    id: a.address ?? record?.id ?? null,
    name: a.name ?? 'Unknown pool',
    reserveUsd: num(a.reserve_in_usd),
    dailyVolumeUsd: num(a.volume_usd?.h24),
    baseTokenPriceUsd: num(a.base_token_price_usd),
    tokenPriceUsd,
    priceUsd: tokenPriceUsd,
    quoteTokenPriceUsd: num(a.quote_token_price_usd),
    marketCapUsd: num(a.market_cap_usd),
    fdvUsd: num(a.fdv_usd),
    poolCreatedAt: a.pool_created_at ?? null,
    priceChange24h: num(a.price_change_percentage?.h24),
    transactions24h: a.transactions?.h24 ?? null,
    feeBps: num(a.pool_fee_percentage) === null ? 25 : num(a.pool_fee_percentage) * 100,
    source: 'CoinGecko API onchain pool data',
  };
}

export function normalisePools(payload, tokenMint = null) {
  const records = Array.isArray(payload?.data) ? payload.data : payload?.data ? [payload.data] : [];
  return records.map(r => normalisePool(r, tokenMint)).filter(p => p.id && p.reserveUsd > 0);
}

/** Page through every pool page the API returns, never a fixed top slice. */
export async function collectTokenPools(fetchPage, tokenMint = null, { maxPages = 25, dustFloorUsd = 100 } = {}) {
  const found = [];
  for (let page = 1; page <= maxPages; page++) {
    const payload = await fetchPage(page);
    const records = Array.isArray(payload?.data) ? payload.data : [];
    found.push(...normalisePools(payload, tokenMint));
    if (records.length < 20) break;
  }
  const seen = new Set();
  return found.filter(p => p.reserveUsd > dustFloorUsd && !seen.has(p.id) && seen.add(p.id));
}

export function normaliseTokenInfo(payload) {
  const a = payload?.data?.attributes ?? {};
  const d = a.holders?.distribution_percentage ?? {};
  const pct = v => { const n = num(v); return n === null ? null : n / 100; };
  const top10Share = pct(d.top_10);
  return {
    address: a.address ?? null, name: a.name ?? null, symbol: a.symbol ?? null,
    decimals: a.decimals ?? null, holderCount: a.holders?.count ?? null,
    holders: top10Share === null ? null : {
      top10Share, top20Share: pct(d['11_20']) === null ? null : top10Share + pct(d['11_20']),
      restShare: pct(d.rest), source: 'CoinGecko token info',
      lastUpdated: a.holders?.last_updated ?? null,
      flag: top10Share > 0.5 ? 'concentrated' : top10Share > 0.3 ? 'watch' : 'spread',
    },
    mintAuthority: a.mint_authority ?? null, freezeAuthority: a.freeze_authority ?? null,
    gtScore: num(a.gt_score),
  };
}

export function normaliseOhlcv(payload) {
  const rows = payload?.data?.attributes?.ohlcv_list ?? [];
  return rows.map(row => ({
    timestamp: row[0], open: row[1], high: row[2], low: row[3], close: row[4], volume: row[5],
  })).filter(c => [c.timestamp,c.open,c.high,c.low,c.close,c.volume].every(Number.isFinite))
    .sort((a,b)=>a.timestamp-b.timestamp);
}
