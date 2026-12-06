from pathlib import Path
from xml.sax.saxutils import escape
out=Path(__file__).resolve().parents[1]/'figures'
out.mkdir(exist_ok=True)
def svg(name,title,subtitle,headers,rows,foot):
 w=1200; h=180+70*len(rows)
 v=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img"><title>{escape(title)}</title><desc>{escape(subtitle)}</desc><rect width="{w}" height="{h}" fill="#ffffff"/>']
 def txt(x,y,s,size=25,weight=400,fill="#142b4a"):
  v.append(f'<text x="{x}" y="{y}" font-family="Arial,sans-serif" font-size="{size}" font-weight="{weight}" fill="{fill}">{escape(str(s))}</text>')
 txt(40,45,title,35,700);txt(40,80,subtitle,20,400)
 xs=[40,590,800,1000]
 v.append('<rect x="24" y="100" width="1152" height="44" rx="6" fill="#e9eff8"/>')
 for x,s in zip(xs,headers):txt(x,130,s,20,700)
 for i,row in enumerate(rows):
  y=151+70*i
  v.append(f'<rect x="24" y="{y}" width="1152" height="61" rx="5" fill="{["#f5f7fa","#ffffff"][i%2]}"/>')
  for x,s in zip(xs,row):txt(x,y+38,s,24,600 if x==40 else 400)
 txt(40,h-13,foot,18,400,"#475569");v.append('</svg>')
 (out/name).write_text(''.join(v))
svg('native-dvp.svg','Native DvP: both legs reconciled','Local synthetic network | 6 December 2026',['Participant','Before X','After X','Change'],[['A · buyer','133','126','−7'],['B · seller','33','40','+7'],['C · control','34','34','0'],['Total','200','200','0']],'NFT #101: B → A, withdrawn and unlocked. Source: native-swap-resume.jsonl.')
svg('testnet-dvp.svg','Public testnet: fee-adjusted settlement','Enygma Public testnet pilot | 6 December 2026',['Shielded balance','Before*','After','Change'],[['A · USDr','2.00','1.63','−0.37'],['B · USDr','0.00','0.37','+0.37'],['A+B · USDr','2.00','2.00','0'],['A+B · RLS','2478.22','2196.70','−281.52']],'*Pre-trade RLS calculated from funding/fees. Post-trade balances from app.')
svg('testnet-cancellation.svg','Public testnet: separate cancelled offer','Offer 0.21 USDr for 11 RLS | 6 December 2026',['Shielded balance','Before','After','Change'],[['A · USDr','1.63','1.63','0'],['B · USDr','0.37','0.37','0'],['A · RLS','926.87','689.51','−237.36'],['B · RLS','1269.83','1269.83','0']],'Whole 1.63-USDr input note returned; offer fee 126.96 + cancellation fee 110.40 RLS.')

svg('native-compliance.svg','Selective policy enforcement','Two local deployments | three token sets | 6 Dec 2026',['Operation','Before freeze','During freeze','After lift'],[['B / X outgoing','—','Reverted','—'],['B / X DvP entry','—','Reverted','—'],['A → C / X','Settled','Settled','—'],['A → B / Y','Settled','Settled','—'],['A → B / X','Settled','Not tested','Settled']],'Matched-direction controls only. Six mined denials across three token sets; two local deployments.')
