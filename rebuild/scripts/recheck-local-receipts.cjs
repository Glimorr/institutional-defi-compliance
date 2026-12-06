/* Read-only, synthetic local network only. Run inside contracts container with JSONL on stdin. */
const fs=require('fs');
const ids={H:1337,A:12345,B:12346,C:12347};
async function main(){
 const lines=fs.readFileSync(0,'utf8').trim().split('\n').map(JSON.parse);
 const unique=new Map();
 for(const x of lines)if(x.node in ids && x.raw?.transactionHash && x.raw?.blockHash)
  unique.set(x.node+':'+x.raw.transactionHash.toLowerCase(),x);
 let ok=0, failed=0;
 async function rpc(url,method,params){const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});const j=await r.json();if(j.error)throw Error(j.error.message);return j.result;}
 const urls={};
 for(const n of Object.keys(ids)){
  const u=new URL(process.env[(n==='H'?'PNH':'PRIVACY_NODE_'+n)+'_RPC_URL']);
  if(u.protocol!=='http:'||! /^(private-hub|private-network-hub|privacy-node-[abc]|pn-[abc]|pl-[abc])$/.test(u.hostname))throw Error('not local');
  if(Number(await rpc(u.href,'eth_chainId',[]))!==ids[n])throw Error('wrong chain');
  urls[n]=u.href;
 }
 for(const x of unique.values()){
  try{const a=x.raw;const r=await rpc(urls[x.node],'eth_getTransactionReceipt',[a.transactionHash]);const b=await rpc(urls[x.node],'eth_getBlockByNumber',[a.blockNumber,false]);const pass=!!(r&&b&&r.transactionHash===a.transactionHash&&r.status===a.status&&r.blockHash===a.blockHash&&b.hash===a.blockHash&&b.transactions.includes(a.transactionHash)&&JSON.stringify(r.logs)===JSON.stringify(a.logs));
   if(pass)ok++;else failed++; console.log(JSON.stringify({node:x.node,label:x.label,hash:a.transactionHash,status:a.status,block:a.blockNumber,pass}));
  }catch(e){failed++;console.log(JSON.stringify({node:x.node,hash:x.raw.transactionHash,pass:false,error:e.message}));}
 }
 console.log(JSON.stringify({summary:true,unique:unique.size,ok,failed}));if(failed)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
