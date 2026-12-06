/*
 * Isolated demo network only. Uses the local stack's synthetic system signer.
 * No public RPC, mainnet/testnet signatures or user credentials.
 * Native financial operations; receipts and balance observations written as JSONL.
 */
const hre = require('hardhat');
const { ethers } = hre;
const fs = require('fs');
const assert = require('node:assert/strict');
const path = '/tmp/glimor-native-independent.jsonl';
const allowed = {
  H: ['private-hub', 1337n],
  A: ['privacy-node-a', 12345n],
  B: ['privacy-node-b', 12346n],
  C: ['privacy-node-c', 12347n]
};
const nodes = {};
const tag = process.env.QUEST_RUN_TAG || 'W1IND';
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
async function makeToken(symbol) {
  const A=nodes.A,H=nodes.H;
  assert(!(await H.registry.getAllTokens()).some(t=>t.symbol===symbol),'Run tag already exists; do not overwrite existing assets');
  A.signer.reset();
  const factory=await ethers.getContractFactory('ProductionEnygmaToken',A.signer);
  const t=await factory.deploy('Synthetic '+symbol,symbol,await A.endpoint.getAddress(),{gasLimit:10000000});
  await t.waitForDeployment();
  const dep=t.deploymentTransaction();
  emit('receipt',{node:'A',label:symbol+' deploy',hash:dep.hash,raw:await A.provider.send('eth_getTransactionReceipt',[dep.hash])});
  const a=await t.getAddress();
  await send('A',symbol+' register',()=>A.registry.registerToken(a,{gasLimit:5000000}));
  await send('A',symbol+' authorize',()=>A.registry.updatePrivacyNodeStatus(a,2));
  await send('A',symbol+' submit',()=>A.registry.submitToHub(a));
  const entry=await poll(symbol+' hub registration',async()=>(await H.registry.getAllTokens()).find(t=>t.symbol===symbol&&t.resourceId!==ethers.ZeroHash));
  await send('H',symbol+' approve',()=>H.registry.updateStatus(entry.resourceId,1,{gasLimit:5000000}));
  await poll(symbol+' source authorized',async()=>await A.registry.getHubStatus(a)===2n && await A.endpoint.getAddressByResourceId(entry.resourceId)===a);
  assert.equal(await t.decimals(),18n);
  await send('A',symbol+' mint',()=>t.mint(owner,units(200)));
  emit('token',{symbol,resourceId:entry.resourceId,source:a,balances:await balances(entry.resourceId)});
  return entry.resourceId;
}
async function transfer(res,from,to,amount,label) {
  const pre=await balances(res);
  const t=await token(from,res); assert(t);
  const value=units(amount);
  assert(BigInt(pre[from])>=value);
  const destBefore=pre[to]===null?0n:BigInt(pre[to]);
  const blockBefore=await nodes[to].provider.getBlockNumber();
  await send(from,label,()=>t.crossTransfer([owner],[value],[nodes[to].chainId],[[]],{gasLimit:10000000}));
  const post=await poll(label+' destination balance',async()=>{
    const b=await balances(res);
    return b[to]!==null&&BigInt(b[to])===destBefore+value?b:null;
  });
  assert.equal(BigInt(post[from]),BigInt(pre[from])-value);
  assert.equal(sum(post),sum(pre),'Settled balance conservation');
  const destToken=await token(to,res);
  const events=await destToken.queryFilter(destToken.filters.Transfer(null,owner),blockBefore,'latest');
  for(const ev of events) {
    const raw=await nodes[to].provider.send('eth_getTransactionReceipt',[ev.transactionHash]);
    emit('destination-receipt',{node:to,label,hash:ev.transactionHash,raw});
  }
  emit('settled',{label,from,to,amount,pre,post,total:sum(post)});
}
async function verifyFreeze(res,expected){
  const snapshot=await poll('freeze propagation',async()=>{
    const hub=await nodes.H.registry.isTokenFrozenForParticipant(res,nodes.B.chainId);
    const matrix={};
    for(const n of ['A','B','C']) {
      matrix[n]={};
      for(const p of ['A','B','C']) matrix[n][p]=await nodes[n].registry.getFrozenTokenForParticipant(res,nodes[p].chainId);
    }
    return hub===expected&&Object.values(matrix).every(r=>r.B===expected&&!r.A&&!r.C)?{hub,matrix}:null;
  });
  emit('policy-propagated',{resource:res,expected,...snapshot});
}
async function deniedSource(res,label,operation){
  const pre=await balances(res);
  const t=await token('B',res);
  let rejected=false;
  try { await operation(t); }
  catch(e){rejected=true;emit('expected-denial',{label,shortMessage:e.shortMessage||e.message,data:e.data??null});}
  const post=await balances(res);
  assert(rejected,'Expected refusal was not observed; stop and investigate privately');
  assert.deepEqual(post,pre);
  emit('unchanged-balances',{label,pre,post});
}

async function denied(n,res,label,method){
 const t=await token(n,res),pre=await balances(res);
 const expected=ethers.id('RaylsApp__HubNotActive(address,uint8,uint8)').slice(0,10);
 let error;
 try{await method(t,true)}catch(e){error=e.data||e.error?.data;emit('static-revert',{label,data:error});}
 assert(typeof error==='string'&&error.slice(0,10)===expected,'Unexpected denial reason');
 nodes[n].signer.reset();let hash;
 try{const tx=await method(t,false);hash=tx.hash;await tx.wait(1,60000)}catch(e){hash=hash||e.receipt?.hash;}
 assert(hash);
 const raw=await nodes[n].provider.send('eth_getTransactionReceipt',[hash]);emit('denial-receipt',{node:n,label,hash,raw});
 assert(raw&&raw.status==='0x0');
 const post=await balances(res);assert.deepEqual(post,pre);emit('unchanged-balances',{label,pre,post});
}
async function main(){
 assert(!fs.existsSync(path));for(const n of ['H','A','B','C'])await connect(n);
 owner=await nodes.A.signer.getAddress();
 const initial=await nodes.H.registry.getAllTokens();
 assert(!initial.some(t=>/^W1R2|^W1REP|^W1IND/.test(t.symbol)),'Research assets from prior runs unexpectedly present');
 emit('independent-start',{project:'glimor-decw1-independent-20261206',initialTokens:initial.map(t=>({symbol:t.symbol,resourceId:t.resourceId})),blocks:Object.fromEntries(await Promise.all(Object.entries(nodes).map(async([n,o])=>{const b=await o.provider.getBlock('latest');const g=await o.provider.getBlock(0);return [n,{number:b.number,hash:b.hash,genesis:g.hash}]})))});
 const X=await makeToken(tag+'X'),Y=await makeToken(tag+'Y');
 await transfer(X,'A','B',9,'fresh baseline X A to B');
 await transfer(X,'A','C',9,'fresh baseline X A to C');
 await transfer(Y,'A','B',9,'fresh baseline Y A to B');
 await send('H','fresh freeze X/B',()=>nodes.H.registry.freezeToken(X,[nodes.B.chainId]));
 await verifyFreeze(X,true);
 await denied('B',X,'fresh B/X outgoing',async(t,sim)=>sim?t.crossTransfer.staticCall([owner],[units(2)],[nodes.A.chainId],[[]]):t.crossTransfer([owner],[units(2)],[nodes.A.chainId],[[]],{gasLimit:10000000}));
 await denied('B',X,'fresh B/X DvP',async(t,sim)=>sim?t.depositToDvp.staticCall(units(2)):t.depositToDvp(units(2),{gasLimit:10000000}));
 await transfer(X,'A','C',2,'fresh unaffected X/C');
 await transfer(Y,'A','B',2,'fresh unaffected Y/B');
 await send('H','fresh restore X/B',()=>nodes.H.registry.unfreezeToken(X,[nodes.B.chainId]));
 await verifyFreeze(X,false);
 await transfer(X,'A','B',2,'fresh restored X/B');
 emit('fresh-assets-complete',{X,Y,balancesX:await balances(X),balancesY:await balances(Y)});
}
main().catch(e=>{emit('failure',{message:e.shortMessage||e.message,data:e.data??null});process.exitCode=1});
