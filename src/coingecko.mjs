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
  poolOhlcv(address, timeframe = 'day', limit = 90) {
    return this.get(`/networks/solana/pools/${encodeURIComponent(address)}/ohlcv/${timeframe}`, { aggregate:1, limit, currency:'usd' });
  }
}

const num = value => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export function normalisePool(record) {
  const a = record?.attributes ?? {};
  return {
    id: a.address ?? record?.id ?? null,
    name: a.name ?? 'Unknown pool',
    reserveUsd: num(a.reserve_in_usd),
    dailyVolumeUsd: num(a.volume_usd?.h24),
    baseTokenPriceUsd: num(a.base_token_price_usd),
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

export function normalisePools(payload) {
  const records = Array.isArray(payload?.data) ? payload.data : payload?.data ? [payload.data] : [];
  return records.map(normalisePool).filter(p => p.id && p.reserveUsd > 0);
}

export function normaliseOhlcv(payload) {
  const rows = payload?.data?.attributes?.ohlcv_list ?? [];
  return rows.map(row => ({
    timestamp: row[0], open: row[1], high: row[2], low: row[3], close: row[4], volume: row[5],
  })).filter(c => [c.timestamp,c.open,c.high,c.low,c.close,c.volume].every(Number.isFinite))
    .sort((a,b)=>a.timestamp-b.timestamp);
}
