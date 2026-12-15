import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateSingleExit, maxPositionForCost, exitDays, candleStats, allocateExit, buildExitPlan } from '../src/exit-maths.mjs';
import { CoinGeckoClient, normalisePools, normaliseOhlcv } from '../src/coingecko.mjs';

test('single exit matches constant product hand calculation', () => {
  const r = estimateSingleExit({positionUsd:1000,reserveUsd:20000,feeBps:0});
  assert.ok(Math.abs(r.proceedsUsd - 10000*1000/11000) < 1e-9);
  assert.ok(Math.abs(r.costBps - 909.0909) < 0.001);
});
test('fee adds cost and max position inverts cost cap', () => {
  const max = maxPositionForCost({reserveUsd:100000,maxCostBps:200,feeBps:25});
  const r = estimateSingleExit({positionUsd:max,reserveUsd:100000,feeBps:25});
  assert.ok(Math.abs(r.costBps-200)<0.01);
  assert.equal(maxPositionForCost({reserveUsd:100000,maxCostBps:25,feeBps:25}),0);
});
test('exit days uses participation capacity', () => {
  assert.deepEqual(exitDays({positionUsd:10000,dailyVolumeUsd:20000,participationRate:0.1}), {dailyCapacityUsd:2000,exactDays:5,wholeDays:5});
});
test('candle stats median drawdown zero volume', () => {
  const s=candleStats([
    {timestamp:3,open:8,high:8,low:8,close:8,volume:0},
    {timestamp:1,open:10,high:10,low:10,close:10,volume:100},
    {timestamp:2,open:12,high:12,low:12,close:12,volume:300},
  ]);
  assert.equal(s.medianVolumeUsd,100);
  assert.ok(Math.abs(s.maxDrawdown-(1-8/12))<1e-12);
  assert.equal(s.zeroVolumeShare,1/3);
});
test('allocation routes across pools and beats deepest only', () => {
  const pools=[
    {id:'a',name:'A',reserveUsd:100000,dailyVolumeUsd:1000000,feeBps:25},
    {id:'b',name:'B',reserveUsd:80000,dailyVolumeUsd:1000000,feeBps:25},
    {id:'c',name:'C',reserveUsd:60000,dailyVolumeUsd:1000000,feeBps:25},
  ];
  const plan=buildExitPlan({positionUsd:30000,pools,days:3,participationRate:0.1});
  assert.equal(plan.base.complete,true);
  assert.equal(plan.base.allocations.length,3);
  assert.ok(plan.routingSavingUsd>0);
  assert.ok(plan.stressed.costUsd>plan.base.costUsd);
});
test('volume caps can make exit incomplete fail closed', () => {
  const r=allocateExit({positionUsd:10000,pools:[{id:'a',name:'A',reserveUsd:1000000,dailyVolumeUsd:1000}],days:2,participationRate:0.1});
  assert.equal(r.complete,false);
  assert.ok(r.unallocatedUsd>9000);
});
test('invalid inputs rejected', () => {
  assert.throws(()=>estimateSingleExit({positionUsd:0,reserveUsd:10}),RangeError);
  assert.throws(()=>allocateExit({positionUsd:10,pools:[]}),RangeError);
});
test('CoinGecko client sends demo header and normalises payloads', async () => {
  let seen;
  const client=new CoinGeckoClient({apiKey:'test-key',apiType:'demo',fetchImpl:async(url,opts)=>{
    seen={url:String(url),opts};
    return {ok:true,json:async()=>({data:[{id:'solana_x',attributes:{address:'x',name:'SOL / USDC',reserve_in_usd:'1000',volume_usd:{h24:'500'},pool_fee_percentage:'0.25'}}]})};
  }});
  const pools=normalisePools(await client.tokenPools('mint'));
  assert.match(seen.url,/networks\/solana\/tokens\/mint\/pools/);
  assert.equal(seen.opts.headers['x-cg-demo-api-key'],'test-key');
  assert.equal(pools[0].feeBps,25);
  assert.deepEqual(normaliseOhlcv({data:{attributes:{ohlcv_list:[[2,1,2,0.5,1.5,10],[1,1,1,1,1,5]]}}}).map(c=>c.timestamp),[1,2]);
});
