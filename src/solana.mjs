/**
 * Solana RPC read helpers: mint authority, freeze authority, holder
 * concentration and wallet balances. Pure parsers are tested; the fetch
 * wrapper is thin and read only. No signing, no transaction is ever sent.
 */
export const SOLANA_RPC = 'https://api.mainnet-beta.solana.com';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const isSolanaAddress = value => typeof value === 'string' && BASE58.test(value.trim());

/** SPL mint account layout: mintAuthority option (4 + 32), supply u64, decimals u8, isInitialized u8, freezeAuthority option (4 + 32). */
export function parseMintAccount(base64Data) {
  const binary = atob(base64Data);
  const buf = Uint8Array.from(binary, c => c.charCodeAt(0));
  if (buf.length < 82) throw new RangeError('mint account too short');
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const authorityPresent = offset => {
    const tag = view.getUint32(offset, true);
    if (tag === 0) return false;
    if (tag !== 1) throw new RangeError('invalid authority option tag');
    return true;
  };
  return {
    mintAuthorityPresent: authorityPresent(0),
    supplyRaw: view.getBigUint64(36, true).toString(),
    decimals: buf[44],
    isInitialized: buf[45] === 1,
    freezeAuthorityPresent: authorityPresent(46),
  };
}

export function holderConcentration(largestAccounts, supplyRaw) {
  const supply = Number(supplyRaw);
  if (!(supply > 0)) throw new RangeError('supply must be positive');
  const amounts = (largestAccounts ?? []).map(a => Number(a.amount)).filter(v => Number.isFinite(v) && v >= 0)
    .sort((a, b) => b - a);
  const share = n => amounts.slice(0, n).reduce((s, v) => s + v, 0) / supply;
  return {
    accountsRead: amounts.length,
    top1Share: share(1), top5Share: share(5), top10Share: share(10), top20Share: share(20),
    flag: share(10) > 0.5 ? 'concentrated' : share(10) > 0.3 ? 'watch' : 'spread',
  };
}

/** getTokenAccountsByOwner jsonParsed value array -> balances worth planning an exit for. */
export function parseWalletBalances(value) {
  return (value ?? []).map(entry => {
    const info = entry?.account?.data?.parsed?.info ?? {};
    const amount = info.tokenAmount ?? {};
    return {
      mint: info.mint ?? null,
      uiAmount: Number(amount.uiAmount ?? 0),
      decimals: amount.decimals ?? null,
      rawAmount: amount.amount ?? null,
    };
  }).filter(b => b.mint && b.uiAmount > 0).sort((a, b) => b.uiAmount - a.uiAmount);
}

export async function solanaRpc(method, params, { fetchImpl = fetch, endpoint = SOLANA_RPC } = {}) {
  const response = await fetchImpl(endpoint, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.error) throw new Error(`Solana RPC ${method} failed: ${body?.error?.message ?? response.status}`);
  return body.result;
}

export async function mintChecks(mint, opts = {}) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const account = await solanaRpc('getAccountInfo', [mint, { encoding: 'base64' }], opts);
  const supply = await solanaRpc('getTokenSupply', [mint], opts);
  let largest = null, lastError = null;
  const holderAttempts = opts.skipHolders ? 0 : (opts.holderAttempts ?? 4);
  for (let attempt = 0; attempt < holderAttempts && !largest; attempt++) {
    try { largest = await solanaRpc('getTokenLargestAccounts', [mint], opts); }
    catch (error) { lastError = error; await sleep(2000 * (attempt + 1)); }
  }
  const holderError = largest ? null : (opts.skipHolders ? 'skipped, CoinGecko token info is primary' : lastError?.message ?? null);
  if (!account?.value) throw new Error('mint account not found');
  const parsed = parseMintAccount(account.value.data[0]);
  return {
    mint, ...parsed,
    supplyUi: supply.value.uiAmount,
    holders: largest ? holderConcentration(largest.value, supply.value.amount) : null,
    holderError,
    ownerProgram: account.value.owner,
  };
}

export async function walletBalances(wallet, opts = {}) {
  if (!isSolanaAddress(wallet)) throw new RangeError('wallet address invalid');
  const programs = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
  const results = await Promise.all(programs.map(programId => solanaRpc('getTokenAccountsByOwner',
    [wallet.trim(), { programId }, { encoding: 'jsonParsed' }], opts).catch(() => ({ value: [] }))));
  return parseWalletBalances(results.flatMap(r => r.value));
}
