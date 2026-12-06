"""Retrieve our own public testnet evidence independently; no signed requests."""
import json, subprocess, datetime, pathlib, re
base=pathlib.Path(__file__).resolve().parents[1]
src=base/'evidence/public-testnet'; out=src/'rpc';out.mkdir(exist_ok=True)
rpc='https://testnet-rpc.rayls.com/'; explorer='https://testnet-explorer.rayls.com'
def fetch(label,url,req=None):
 cmd=['curl','-fsS','--max-time','15','-A','Mozilla/5.0']
 if req:cmd+=['-H','Content-Type: application/json','--data',json.dumps(req)]
 x={'retrieved_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'url':url,'request':req}
 try:x['response']=json.loads(subprocess.check_output(cmd+[url],stderr=subprocess.STDOUT))
 except Exception as e:x['error']=str(e)
 (out/(label+'.json')).write_text(json.dumps(x,indent=2)+'\n')
 return x.get('response') or {}
def query(label,m,p):
 return fetch(label,rpc,{'jsonrpc':'2.0','id':1,'method':m,'params':p}).get('result')
chain=query('chain','eth_chainId',[]); assert int(chain,16)==7295799
hashes={}
for f in sorted(src.glob('*-links.json')):
 try:
  for r in json.loads(f.read_text()):
   m=re.fullmatch(r'https://testnet-explorer\.rayls\.com/tx/(0x[a-fA-F0-9]{64})',r['href'])
   if m:hashes.setdefault(m.group(1).lower(), f.stem+'-'+m.group(1)[2:10])
 except Exception:pass
summary=[]
for h,label in hashes.items():
 tx=query(label+'-tx','eth_getTransactionByHash',[h])
 rec=query(label+'-receipt','eth_getTransactionReceipt',[h])
 exp=fetch(label+'-explorer',explorer+'/api/v2/transactions/'+h)
 block=query(label+'-block','eth_getBlockByNumber',[tx['blockNumber'],False]) if tx else None
 member=bool(tx and block and tx['blockHash']==block['hash'] and h in [v.lower() for v in block['transactions']])
 receipt_match=bool(rec and tx and rec['transactionHash'].lower()==h and rec['blockHash']==tx['blockHash'])
 e={'label':label,'hash':h,'block':int(tx['blockNumber'],16) if tx else None,'rpc_block_membership':member,'rpc_receipt_available':bool(rec),'receipt_match':receipt_match,'receipt_status':rec.get('status') if rec else None,'rpc_logs':len(rec['logs']) if rec else None,'explorer_status':exp.get('status'),'calldata_match':bool(tx and exp.get('raw_input') and exp['raw_input'].lower()==tx['input'].lower())}
 summary.append(e);print(json.dumps(e),flush=True)
(src/'verified-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
