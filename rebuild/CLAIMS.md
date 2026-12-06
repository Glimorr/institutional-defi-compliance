# Claim ledger — December 6, 2026
| Claim | Evidence | Boundary |
|---|---|---|
| Participant-specific X restriction propagated | native-controls-v3.jsonl; native-fresh-assets.jsonl | Local demo; same signer across chains |
| B/X transfer and DvP entry denied | same files, mined receipts status 0 | Six denials total; not general sanctions coverage |
| Controls and restoration settled | same files plus native-policy-run2-baselines.jsonl | 18 transfers across three token sets; two local deployments |
| Local DvP funding round trip | native-dvp-roundtrip.jsonl; native-dvp-resume.jsonl | 10 X; 133→123→133 |
| Two-asset swap | native-dvp-swap.jsonl; native-swap-resume.jsonl | NFT 101, 7 X; 200 X total |
| Cancellation | native-swap-resume.jsonl | NFT 102; unchanged cash; no payment leg matched |
| Operator can read tested DvP | evidence/audit API records and rendered screenshots | Local operator; no independent external auditor key |
| Public DvP accepted | public-testnet offer and accept links, raw RPC and UI snapshots | Testnet, 0.37 USDr vs 17 RLS; fee-adjusted UI balances |
| Public DvP cancelled | cancel-offer and cancel links, final UI snapshots | 0.21-USDr offer; whole 1.63-USDr input note returned; not a general note-lock rule |
| Public RPC authentication | verified-summary.json, raw RPC/Explorer files | Nine own transactions; no claim plaintext amounts recoverable |
| Mainnet vault allowlist distinction | evidence/mainnet, pinned block 15873105 | One listed address vs zero address; not KYC, deposit eligibility or full vault security |

Independent core replication: evidence/independent/native-independent.jsonl and separate live-local-recheck.jsonl (28/28); separate storage and block comparison files. Original full private recheck: 87/87. Curated archive: 86 receipt rows; see EVIDENCE-SCOPE.md. Both networks ran on the same host and same images.

Supplementary ordinary-transfer health check (6 December 2026): four unrestricted transfers on the second deployment settled, with eight matching live local receipts and starting balances restored. This brings the completed-transfer count to 22 (18 core plus four ordinary) and the private local receipt recheck count to 123 (87+28+8). This follow-up did not replicate the initial policy-active reverse-direction condition or establish a vulnerability. Private diagnostic triage remains separate.
