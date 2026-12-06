"""Read-only deployed vault checks; no writes, signatures, funds or KYC."""
import json, pathlib, subprocess,datetime
out=pathlib.Path(__file__).resolve().parents[1]/"evidence"/"rpc"
url="https://mainnet-rpc.rayls.com/"
vault="0x1811630b90e6966573e809270a5e9316a25de6fe"
example="0x641877c820482f40f14d427040cbf02395c35d3c"
# Publicly listed address from the previously verified allowlist transaction.
# Zero address is a read-only comparison input, not a transacting user.
def rpc(label,method,params):
    req={"jsonrpc":"2.0","id":1,"method":method,"params":params}
    raw=subprocess.check_output(["curl","-fsS","--max-time","15","-A","Mozilla/5.0","-H","Content-Type: application/json","--data",json.dumps(req),url])
    res=json.loads(raw)
    (out/("mainnet-vault-"+label+".json")).write_text(json.dumps({"retrieved_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),"url":url,"request":req,"response":res},indent=2)+"\n")
    return res
chain=rpc("chain","eth_chainId",[])["result"]; assert int(chain,16)==72957
block=rpc("height","eth_blockNumber",[])["result"]
b=rpc("block","eth_getBlockByNumber",[block,False])["result"]
print("Pinned block",int(block,16),b["hash"],flush=True)
code=rpc("code","eth_getCode",[vault,block]); print("Proxy bytecode bytes", (len(code["result"])-2)//2 if code.get("result") else code,flush=True)
slot="0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc"
imp=rpc("implementation","eth_getStorageAt",[vault,slot,block]); print("EIP1967 storage",imp.get("result",imp),flush=True)
def call(label,data):
    return rpc(label,"eth_call",[{"to":vault,"data":data},block])
v=call("version","0x54fd4d50")
if v.get("result"):
    x=bytes.fromhex(v["result"][2:]); o=int.from_bytes(x[:32],"big"); n=int.from_bytes(x[o:o+32],"big"); print("Version",x[o+32:o+32+n].decode(),flush=True)
else: print("Version query",v,flush=True)
for label,addr in [("listed-address",example),("zero-address","0x"+"0"*40)]:
    r=call(label,"0xbabcc539"+addr[2:].rjust(64,"0")); print("isAllowed",label, bool(int(r["result"],16)) if r.get("result") else r,flush=True)
