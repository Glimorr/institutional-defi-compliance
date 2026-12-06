/*
 * Isolated demo network only. Uses the local stack's synthetic system signer.
 * No public RPC, mainnet/testnet signatures or user credentials.
 * Native financial operations; receipts and balance observations written as JSONL.
 */
const hre = require('hardhat');
const { ethers } = hre;
const fs = require('fs');
const assert = require('node:assert/strict');
const path = '/tmp/glimor-native-swap.jsonl';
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

async function nft(n,res){
 const addr=await nodes[n].endpoint.getAddressByResourceId(res);
 if(addr===ethers.ZeroAddress)return null;
 assert.notEqual(await nodes[n].provider.getCode(addr),'0x');
 return ethers.getContractAt('ProductionErc721Dvp',addr,nodes[n].signer);
}
async function nftOwner(t,id){
 if(!t)return null;
 try{return await t.ownerOf(id);}catch{return null;}
}
async function nftState(res,id){
 const a=await nft('A',res),b=await nft('B',res);
 return {A:{owner:await nftOwner(a,id),locked:a?await a.lockedForDvp(id):null},
         B:{owner:await nftOwner(b,id),locked:b?await b.lockedForDvp(id):null}};
}
async function oneEvent(contract,filter,start,label){
 const ev=await poll(label,async()=>{
  const es=await contract.queryFilter(filter,start,'latest');
  if(es.length>1)throw Error('Ambiguous events');
  return es.length===1?es[0]:null;
 },120000);
 await eventReceipt('H',nodes.H.provider,ev,label);
 return ev;
}
async function main(){
 assert(!fs.existsSync(path));
 for(const n of ['H','A','B','C'])await connect(n);
 owner=await nodes.A.signer.getAddress();
 const H=nodes.H,A=nodes.A,B=nodes.B;
 const X=(await H.registry.getAllTokens()).find(t=>t.symbol==='W1R2X').resourceId;
 const before=await balances(X),price=units(7);
 assert.equal(sum(before),units(200));
 assert.equal(await H.registry.isTokenFrozenForParticipant(X,A.chainId),false);
 assert.equal(await H.registry.isTokenFrozenForParticipant(X,B.chainId),false);
 const cashA=await token('A',X),cashB=await token('B',X);
 const ef=await ethers.getContractAt('EnygmaFactory',await H.reg.getContract('EnygmaFactory'),H.signer);
 const integration=await ethers.getContractAt('EnygmaDvpIntegration',await ef.getDvpIntegrationAddress(X),H.signer);
 const teleport=await ethers.getContractAt('DvpTeleport',await H.reg.getContract('DvpTeleport'),H.signer);
 const name='W1R2NFT';
 assert(!(await H.registry.getAllTokens()).some(t=>t.symbol===name),'Existing NFT symbol; abort without redeploy');
 B.signer.reset();
 const f=await ethers.getContractFactory('ProductionErc721Dvp',B.signer);
 const seller=await f.deploy('https://example.invalid/synthetic/','Synthetic settlement asset',name,await B.endpoint.getAddress(),{gasLimit:10000000});
 await seller.waitForDeployment();
 const deployment=seller.deploymentTransaction();
 emit('receipt',{node:'B',label:'NFT deployment',hash:deployment.hash,raw:await B.provider.send('eth_getTransactionReceipt',[deployment.hash])});
 const addr=await seller.getAddress();
 await send('B','NFT register',()=>B.registry.registerToken(addr,{gasLimit:5000000}));
 await send('B','NFT authorize',()=>B.registry.updatePrivacyNodeStatus(addr,2));
 await send('B','NFT submit to Hub',()=>B.registry.submitToHub(addr));
 const entry=await poll('NFT Hub registration',async()=>(await H.registry.getAllTokens()).find(t=>t.symbol===name&&t.resourceId!==ethers.ZeroHash));
 const N=entry.resourceId;
 await send('H','NFT approve',()=>H.registry.updateStatus(N,1,{gasLimit:5000000}));
 await poll('NFT source authorized',async()=>await B.registry.getHubStatus(addr)===2n && await B.endpoint.getAddressByResourceId(N)===addr);
 const approved=(await H.registry.getAllTokens()).find(t=>t.resourceId===N);
 emit('asset-registered',{resource:N,source:addr,hubToken:approved.tokenAddress,standard:approved.ercStandard});
 assert.notEqual(approved.tokenAddress,ethers.ZeroAddress);
 const hubNFT=approved.tokenAddress;
 // Native cash deposit, verified by the actual deployed ABI.
 let start=await H.provider.getBlockNumber();
 await send('A','fund swap with 7 X',()=>cashA.depositToDvp(price,{gasLimit:10000000}));
 await oneEvent(integration,integration.filters.DepositToDvpSuccesful(),start,'swap cash deposit proof');
 // NFT deposit, verify a Hub commitment for this asset.
 const id=101n;
 await send('B','mint NFT 101',()=>seller.mint(owner,id,[],{gasLimit:5000000}));
 assert.equal(await seller.ownerOf(id),owner);
 start=await H.provider.getBlockNumber();
 await send('B','lock NFT 101 in DvP',()=>seller.depositIntoDvp(id,{gasLimit:5000000}));
 await oneEvent(teleport,teleport.filters.Commitments(hubNFT),start,'NFT 101 deposit commitment');
 assert.equal(await seller.lockedForDvp(id),true);
 emit('funded',{before,cash:await balances(X),asset:await nftState(N,id)});
 const shared=ethers.id('glimor-dec-w1-native-swap-101');
 start=await H.provider.getBlockNumber();
 await send('B','seller swap request',()=>seller.swapWithDvpForEnygma(id,price,X,A.chainId,shared,0,{gasLimit:5000000}));
 await oneEvent(teleport,teleport.filters.SwapInitiated(shared),start,'swap initiated');
 const completeStart=await H.provider.getBlockNumber();
 await send('A','buyer swap request',()=>cashA.swapWithDvpForERC721(id,N,price,B.chainId,shared,0,{gasLimit:5000000}));
 await oneEvent(teleport,teleport.filters.SwapCompleted(shared),completeStart,'atomic Hub swap completion');
 const delivery=await poll('NFT delivery to A',async()=>{
 const b=await nftState(N,id);return b.A.owner===owner&&b.A.locked===true&&b.B.owner===null?b:null;
 },120000);
 emit('delivery-in-escrow',{shared,asset:delivery});
 const buyer=await nft('A',N);
 await send('A','buyer NFT withdrawal',()=>buyer.withdrawFromDvp(id,{gasLimit:5000000}));
 const unlk=await poll('buyer NFT unlock',async()=>!(await buyer.lockedForDvp(id))&&await buyer.ownerOf(id)===owner);
 assert(unlk);
 start=await H.provider.getBlockNumber();
 const wit=await send('B','seller withdraw 7 X',()=>cashB.callWithdrawFromDvp(price,{gasLimit:10000000}));
 const ref=wit.logs.filter(l=>l.address.toLowerCase()===cashB.target.toLowerCase()).map(l=>{try{return cashB.interface.parseLog(l)}catch{return null}}).filter(Boolean).find(l=>l.name==='transactionReferenceId').args[0];
 await oneEvent(integration,integration.filters.WithdrawFromDvpSuccesful(),start,'seller withdrawal proof');
 const after=await poll('seller payment balance',async()=>{const b=await balances(X);return BigInt(b.B)===BigInt(before.B)+price&&await cashB.referenceIdStatusUint(ref)===5n?b:null;},120000);
 assert.equal(BigInt(after.A),BigInt(before.A)-price);
 assert.equal(after.C,before.C);
 assert.equal(sum(after),sum(before));
 const finalNft=await nftState(N,id);assert.equal(finalNft.A.owner,owner);assert.equal(finalNft.A.locked,false);assert.equal(finalNft.B.owner,null);
 emit('swap-confirmed',{shared,before,after,asset:finalNft,price,withdrawalRef:ref});
 // Independent cancellation scenario: only seller sends an offer, then cancels.
 const cancelId=102n;
 await send('B','mint NFT 102',()=>seller.mint(owner,cancelId,[],{gasLimit:5000000}));
 start=await H.provider.getBlockNumber();
 await send('B','deposit NFT 102',()=>seller.depositIntoDvp(cancelId,{gasLimit:5000000}));
 await oneEvent(teleport,teleport.filters.Commitments(hubNFT),start,'NFT 102 deposit commitment');
 const cancelShared=ethers.id('glimor-dec-w1-native-cancel-102');
 start=await H.provider.getBlockNumber();
 await send('B','offer NFT 102 for 3 X',()=>seller.swapWithDvpForEnygma(cancelId,units(3),X,A.chainId,cancelShared,0,{gasLimit:5000000}));
 await oneEvent(teleport,teleport.filters.SwapInitiated(cancelShared),start,'cancellation offer initiated');
 const cancelStart=await H.provider.getBlockNumber();
 await send('B','cancel unmatched NFT 102 offer',()=>seller.cancelSwap(cancelShared,A.chainId,cancelId,units(3),X,{gasLimit:5000000}));
 await oneEvent(teleport,teleport.filters.SwapCancelled(cancelShared),cancelStart,'Hub cancellation');
 await send('B','withdraw NFT 102 after cancellation',()=>seller.withdrawFromDvp(cancelId,{gasLimit:5000000}));
 await poll('cancelled NFT returned',async()=>await seller.ownerOf(cancelId)===owner&&!(await seller.lockedForDvp(cancelId)),120000);
 const final=await balances(X);assert.deepEqual(final,after);
 const asset=await nftState(N,cancelId);assert.equal(asset.B.owner,owner);assert.equal(asset.B.locked,false);assert.equal(asset.A.owner,null);
 emit('cancellation-confirmed',{shared:cancelShared,cashBefore:after,cashAfter:final,asset});
}
main().catch(e=>{emit('failure',{message:e.shortMessage||e.message,data:e.data??null});process.exitCode=1;});
