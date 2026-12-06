/*
 * Isolated demo network only. Uses the local stack's synthetic system signer.
 * No public RPC, mainnet/testnet signatures or user credentials.
 * Native financial operations; receipts and balance observations written as JSONL.
 */
const hre = require('hardhat');
const { ethers } = hre;
const fs = require('fs');
const assert = require('node:assert/strict');
const path = '/tmp/glimor-native-dvp-resume.jsonl';
const allowed = {
  H: ['private-hub', 1337n],
  A: ['privacy-node-a', 12345n],
  B: ['privacy-node-b', 12346n],
  C: ['privacy-node-c', 12347n]
};
const nodes = {};
const tag = process.env.QUEST_RUN_TAG || 'W1R2';
if (!/^[A-Z0-9]{3,12}$/.test(tag)) throw Error('Invalid run tag');
const stringify = x => JSON.stringify(x, (_, v) => typeof v === 'bigint' ? v.toString() : v);
function emit(kind, data) {
  const line = stringify({utc:new Date().toISOString(),kind,...data});
  fs.appendFileSync(path,line+'\n',{mode:0o600}); console.log(line);
}
async function poll(label,fn,ms=90000) {
  const deadline=Date.now()+ms;
  let error;
  while(Date.now()<deadline) {
    try { const r=await fn(); if(r) return r; }
    catch(e){ error=e.shortMessage||e.message; }
    await new Promise(r=>setTimeout(r,1500));
  }
  throw Error('Timed out: '+label+(error?' '+error:''));
}
async function send(n,label,fn) {
  nodes[n].signer.reset();
  const tx=await fn(); const hash=tx.hash;
  emit('submitted',{node:n,label,hash});
  let receipt;
  try { receipt=await tx.wait(1,60000); }
  catch(e) {
    const raw=await nodes[n].provider.send('eth_getTransactionReceipt',[hash]);
    emit('receipt',{node:n,label,hash,raw}); throw e;
  }
  const raw=await nodes[n].provider.send('eth_getTransactionReceipt',[hash]);
  emit('receipt',{node:n,label,hash,raw});
  assert.equal(receipt.status,1,label);
  return receipt;
}
async function connect(n){
  const [hostname,chainId]=allowed[n];
  const prefix=n==='H'?'PNH':'PRIVACY_NODE_'+n;
  const url=process.env[prefix+'_RPC_URL'];
  const parsed=new URL(url);
  assert.equal(parsed.protocol,'http:');
  // Allow only known local compose service aliases.
  const hosts=n==='H'?['private-hub','private-network-hub']:['privacy-node-'+n.toLowerCase(),'pn-'+n.toLowerCase(),'pl-'+n.toLowerCase()];
  assert(hosts.includes(parsed.hostname),'Refusing non-local host '+parsed.hostname);
  const provider=new ethers.JsonRpcProvider(url);
  const network=await provider.getNetwork();
  assert.equal(network.chainId,chainId,'Unexpected local chain');
  const signer=new ethers.NonceManager(new ethers.Wallet(process.env.PRIVATE_KEY_SYSTEM,provider));
  const reg=await ethers.getContractAt('DeploymentProxyRegistryV1',process.env[prefix+'_DEPLOYMENT_PROXY_REGISTRY'],signer);
  const registry=await ethers.getContractAt(n==='H'?'TokenRegistryV1':'PNTokenRegistryV1',await reg.getContract('TokenRegistry'),signer);
  const endpoint=n==='H'?null:await ethers.getContractAt('EndpointV1',await reg.getContract('Endpoint'),signer);
  nodes[n]={provider,signer,reg,registry,endpoint,chainId};
  emit('network',{node:n,chainId,host:parsed.hostname,registry:await registry.getAddress()});
}
const units=n=>ethers.parseUnits(String(n),18);
async function token(n,res) {
  const a=await nodes[n].endpoint.getAddressByResourceId(res);
  if(a===ethers.ZeroAddress) return null;
  assert.notEqual(await nodes[n].provider.getCode(a),'0x');
  return await ethers.getContractAt('ProductionEnygmaToken',a,nodes[n].signer);
}
let owner;
async function balances(res) {
  const result={};
  for (const n of ['A','B','C']) {
    const t=await token(n,res);
    result[n]=t?String(await t.balanceOf(owner)):null;
  }
  return result;
}
const sum=b=>Object.values(b).reduce((a,v)=>a+(v===null?0n:BigInt(v)),0n);

async function eventReceipt(n,provider,ev,label) {
 const raw=await provider.send('eth_getTransactionReceipt',[ev.transactionHash]);
 assert.equal(raw.status,'0x1');
 emit('proof-event',{node:n,label,hash:ev.transactionHash,args:[...ev.args],raw});
}
async function main(){
 assert(!fs.existsSync(path));
 for(const n of ['H','A','B','C'])await connect(n);
 owner=await nodes.A.signer.getAddress();
 const X=(await nodes.H.registry.getAllTokens()).find(t=>t.symbol==='W1R2X').resourceId;
 const t=await token('A',X);
 const H=nodes.H,A=nodes.A;
 assert.equal(await H.registry.isTokenFrozenForParticipant(X,A.chainId),false);
 const factory=await ethers.getContractAt('EnygmaFactory',await H.reg.getContract('EnygmaFactory'),H.signer);
 const integrationAddr=await factory.getDvpIntegrationAddress(X);
 assert.notEqual(integrationAddr,ethers.ZeroAddress);
 const integration=await ethers.getContractAt('EnygmaDvpIntegration',integrationAddr,H.signer);
 const pre={A:String(units(133)),B:String(units(33)),C:String(units(34))},amount=units(10);
 const dep=await A.provider.getTransactionReceipt('0x2919bb1ea9be62db3195f7b2df22e2f27feb58c00b1caf15c44f9ae9e6362033');
 assert(dep&&dep.status===1);
 const depRef=dep.logs.filter(l=>l.address.toLowerCase()===t.target.toLowerCase()).map(l=>{try{return t.interface.parseLog(l)}catch{return null}}).filter(Boolean).find(l=>l.name==='transactionReferenceId').args[0];
 const depositEvent=(await integration.queryFilter(integration.filters.DepositToDvpSuccesful(),1222,1222)).find(e=>e.transactionHash==='0xe68b3d47d25c52515e8d47f876a17b9682b64eba183d3d6f6ffed3633cc40520');
 assert(depositEvent,'Expected deployed-ABI deposit event missing');
 await eventReceipt('H',H.provider,depositEvent,'deposit proof');
 const held=await balances(X);assert.equal(BigInt(held.A),BigInt(pre.A)-amount);assert.equal(sum(held),sum(pre)-amount);
 emit('deposit-confirmed',{depRef,referenceStatus:await t.referenceIdStatusUint(depRef),pre,held});
 const start=await A.provider.getBlockNumber(), hubWithdrawStart=await H.provider.getBlockNumber();
 const wit=await send('A','withdraw 10 from DvP',()=>t.callWithdrawFromDvp(amount,{gasLimit:10000000}));
 const ref=wit.logs.filter(l=>l.address.toLowerCase()===t.target.toLowerCase()).map(l=>{try{return t.interface.parseLog(l)}catch{return null}}).filter(Boolean).find(l=>l.name==='transactionReferenceId').args[0];
 const withdrawalEvent=await poll('Hub withdrawal proof event',async()=>{
 const es=await integration.queryFilter(integration.filters.WithdrawFromDvpSuccesful(),hubWithdrawStart,'latest');
 return es.length===1?es[0]:null;
 },120000);
 await eventReceipt('H',H.provider,withdrawalEvent,'withdrawal proof');
 const final=await poll('returned balance and withdrawal reference',async()=>{
 const b=await balances(X);
 return b.A===pre.A&&await t.referenceIdStatusUint(ref)===5n?b:null;
 },120000);
 const mints=await t.queryFilter(t.filters.Transfer(ethers.ZeroAddress,owner),start,'latest');
 const mint=mints.find(e=>e.args[2]===amount);assert(mint);
 await eventReceipt('A',A.provider,mint,'returned tokens');
 assert.deepEqual(final,pre);
 emit('roundtrip-confirmed',{depRef,ref,referenceStatus:await t.referenceIdStatusUint(ref),pre,held,final});
}
main().catch(e=>{emit('failure',{message:e.shortMessage||e.message,data:e.data??null});process.exitCode=1;});
