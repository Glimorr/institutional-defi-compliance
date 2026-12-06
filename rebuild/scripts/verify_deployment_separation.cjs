const fs=require('fs'),assert=require('assert/strict');
const start=JSON.parse(fs.readFileSync(0,'utf8')), mode=process.argv[1];
const ids={H:1337,A:12345,B:12346,C:12347};
async function call(url,method,params){const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});return (await r.json()).result}
(async()=>{for(const [n,b] of Object.entries(start.blocks)){
 const u=new URL(process.env[(n==='H'?'PNH':'PRIVACY_NODE_'+n)+'_RPC_URL']);
 assert(u.protocol==='http:'&&/^(private-hub|private-network-hub|privacy-node-[abc]|pn-[abc]|pl-[abc])$/.test(u.hostname));
 assert.equal(Number(await call(u.href,'eth_chainId',[])),ids[n]);
 const got=await call(u.href,'eth_getBlockByNumber',['0x'+b.number.toString(16),false]);
 const same=got?.hash===b.hash;assert.equal(same,mode==='second');
 console.log(JSON.stringify({deployment:mode,node:n,height:b.number,recordedSecondHash:b.hash,queriedHash:got?.hash||null,matched:same}));
}})().catch(e=>{console.error(e.message);process.exitCode=1});
