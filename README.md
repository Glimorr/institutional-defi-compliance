# How can institutions use DeFi and stay compliant?

Financial institutions can use DeFi and meet applicable regulatory requirements by verifying participants, restricting access to regulated assets, monitoring transactions and retaining audit records ([FATF, July 2026](https://www.fatf-gafi.org/en/news/targeted-report-decentralised-finance-2026.html)). [Project Guardian](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live) tested controlled participation on Polygon, [Aave Horizon](https://aave.com/docs/aave-v3/horizon) uses issuer-approved collateral on Ethereum, and [Rayls Private Networks](https://docs.rayls.com/docs/private-network-architecture?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) support participant-specific token controls and operator oversight; none of these mechanisms alone establishes legal compliance.

## Three approaches to institutional DeFi

- **Project Guardian:** DBS, J.P. Morgan and SBI Digital Asset Holdings tested wholesale funding, including a live cross-currency trade and a simulated government-bond exercise, reported by MAS on [2 November 2022](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live). J.P. Morgan and SBI conducted a live FX trade on [Polygon](https://www.jpmorgan.com/insights/payments/blockchain-digital-assets/institutional-defi); this was a pilot, not a general commercial rollout. [DBS also describes the permissioned pools](https://www.dbs.com/newsroom/DBS_One_of_the_first_banks_globally_to_adopt_DeFi_protocols_to_carry_out_foreign_exchange_and_government_securities_transactions).
- **Aave Horizon:** the [Ethereum lending market launched on 26 August 2025](https://aave.com/blog/horizon-launch). Qualified investors can use eligible tokenised real-world assets as collateral, while stablecoin suppliers provide liquidity. [Issuer onboarding and wallet permissioning](https://aave.com/docs/aave-v3/horizon) govern access to restricted collateral.
- **Rayls:** institutions can operate their own Sovereign chains within a governed Private Network, while the Rayls Public Chain supports distribution and DeFi applications. The [Private Network architecture](https://docs.rayls.com/docs/private-network-architecture?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) places participant and token controls at the Hub. Separately, Rayls announced [TokenOne's tokenised Brazilian credit on 11 November 2026](https://www.rayls.com/blog/tokenone-tokenised-brazilian-credit-rayls-public-chain?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor). [Enygma Public](https://docs.rayls.com/docs/enygma-public?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) is a testnet pilot, not evidence of a production private public-chain service.

![Conceptual ledger illustration for this independent research note.](rebuild/figures/cover.png)

## Who can hold and move a regulated asset?

An issuer may need to restrict which wallets hold a security or enter a regulated market. Aave Horizon uses [issuer-level onboarding](https://aave.com/docs/aave-v3/horizon), while a Rayls Private Network operator approves participants and tokens and can [freeze a token for selected chains](https://docs.rayls.com/docs/freezing-tokens?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor).

This research tested the distinction in a local Rayls demo with three participant chains, A, B and C, on 6 December 2026. After restricting token X for B, all three nodes reported the restriction. B's attempted X transfer and DvP entry reverted in mined transactions. A could still send X to C and token Y to B; lifting the restriction allowed A to send X to B again. A repeat with two newly issued tokens reproduced the matched-direction controls. A second independently provisioned three-participant deployment, starting with an empty registry and separate chain storage, reproduced the six settled transfers and two mined rejections.

Across three token sets in two separately provisioned local networks, the recorded runs contained 18 completed cross-chain transfers and six mined denials. Four additional ordinary unrestricted transfers on the second network also settled, with the starting balances restored. These were separate health checks, not repetitions of the policy-active experiment. The 22 are completed transfers, not a success rate; private diagnostic rows are excluded from the curated archive. See [evidence scope](rebuild/EVIDENCE-SCOPE.md). The measured balances reconciled for the completed transfers. These controls establish the observed matched-direction results, not that every unrestricted transfer always settles. The first fresh-token repeat used the original deployment; the second repeat used newly provisioned ledgers on the same computer with the same demo images. All participants used a synthetic signer. This was a test of the selected token and participant rules, not an identity verification or sanctions-screening system.

Local evidence: [three baseline transfers](rebuild/evidence/native/native-policy-run2-baselines.jsonl), [recorded control receipts](rebuild/evidence/native/native-controls-v3.jsonl), [fresh-token repeat](rebuild/evidence/native/native-fresh-assets.jsonl), [curated original receipt recheck](rebuild/evidence/native/live-local-recheck-curated.jsonl), [independent run](rebuild/evidence/independent/native-independent.jsonl), [28-receipt recheck](rebuild/evidence/independent/live-local-recheck.jsonl), and [deployment block comparison](rebuild/evidence/independent/deployment-first-blocks.jsonl). The [ordinary-transfer follow-up](rebuild/evidence/ordinary/ordinary-transfer-health.jsonl) has its own [eight-receipt recheck](rebuild/evidence/ordinary/ordinary-transfer-recheck.jsonl).

![Matched-direction local policy controls across two deployments.](rebuild/figures/native-compliance.png)

## How do payment and asset delivery stay connected?

Delivery-versus-payment (DvP) links payment with asset delivery so one side does not complete the intended exchange without the other. Rayls documents [private DvP on its Private Networks](https://docs.rayls.com/docs/delivery-vs-payment-on-rayls-private-networks?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor).

In a second local experiment on 6 December, A exchanged seven units of synthetic token X for NFT #101 from B. The cash balances changed from 133, 33 and 34 to 126, 40 and 34 across A, B and C. The buyer withdrew the asset, the seller withdrew the payment, and the measured total remained 200 X. In a separate unmatched offer, cancellation returned NFT #102 to B without changing payment balances.

The [local swap and cancellation records](rebuild/evidence/native/native-swap-resume.jsonl), [completed swap audit record](rebuild/evidence/audit/cfc8d823b6852f6b59c55c139de8521a36530b5b919d59707e0ccecc80c7f928.json) and [cancelled swap audit record](rebuild/evidence/audit/ee2309dffdf6da011e0ac102979231a3bdfccb84167c4ef0f1b94ca3144a5e9b.json) show these outcomes. This is a small synthetic test, not a production settlement or a performance benchmark.

![Native synthetic DvP balances and asset delivery.](rebuild/figures/native-dvp.png)

## What can an auditor see?

[Rayls documents](https://docs.rayls.com/docs/enygma-privacy-and-auditing?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) that the Private Network operator can read transfers crossing the Hub but cannot read transactions confined to a participant’s own Sovereign chain or use view keys to spend funds. Rayls' [Auditor Explorer](https://docs.rayls.com/docs/private-network-auditor-explorer?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) displays amounts, addresses and chains. In the local demo, the governance API and rendered Explorer showed both the completed and cancelled DvP records. That is operator-level access; a separately appointed external auditor was not tested.

Enygma Public has a different model. According to its [privacy and oversight documentation](https://docs.rayls.com/docs/enygma-public-who-sees-what?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor), it shields payments from the public, not from the auditor. The public pilot's auditor cannot freeze or move funds. Do not confuse that role with the Private Network operator's governance permissions.

## Public testnet check: settlement and cancellation

On 6 December 2026, the research used two disposable accounts in the Enygma Public testnet pilot. Account A offered 0.37 test USDr for 17 test RLS. B accepted. A's displayed shielded USDr fell from 2 to 1.63, and B's rose from zero to 0.37. The calculated pre-trade shielded RLS total of 2,478.22 (from the recorded funding and fee history) and displayed post-trade total of 2,196.70 differ by 281.52 RLS, matching the offer and acceptance fees of 126.96 and 154.56 RLS.

[Offer transaction](https://testnet-explorer.rayls.com/tx/0x47280b4140a4d9af0310f9b667e8f80583cbfacf545bec671815b1a49bd15ae9) · [Acceptance transaction](https://testnet-explorer.rayls.com/tx/0x343135a7bbdefa12b3f59f781b0789899d3d3c8031ee8c57be2682fdc1881e07).

![Enygma Public testnet participant-app balances and fee reconciliation.](rebuild/figures/testnet-dvp.png)

The second test offered 0.21 USDr for 11 RLS and took the offer back without acceptance. The app returned the entire 1.63-USDr input note; B's displayed balances were unchanged. A paid 126.96 RLS to create the offer and 110.40 RLS to cancel it. A's displayed shielded RLS fell from 926.87 to 689.51.

[Second offer](https://testnet-explorer.rayls.com/tx/0xfa7b5d067d5c8642869cb0328165832a1997a6d576c274ee2b9c293977df09ea) · [Cancellation transaction](https://testnet-explorer.rayls.com/tx/0x2d7978e117262edf3dfb51884c6e60f75a6afab9604b892b06e0f6fab99cf657).

The research retrieved the receipts independently from Rayls' public testnet RPC: all four lifecycle transactions had status 1, matching block membership and explorer calldata. The amounts and balances above were observed in the participant app, not decoded from public receipts. [Full nine-transaction verification](rebuild/evidence/public-testnet/verified-summary.json). No real money was involved.

![Public testnet cancellation and note return.](rebuild/figures/testnet-cancellation.png)

## A deployed eligibility check

Rayls announced TokenOne's Brazilian credit issuance on the Public Chain in November 2026. At Rayls mainnet block 15,873,105, a read-only check of [this deployed vault](https://explorer.rayls.com/address/0x1811630b90e6966573e809270a5e9316a25de6fe) returned version v0.6.0. The same contract reported a previously listed address as allowed and the zero address as not allowed. The [pinned block and calls](rebuild/evidence/mainnet/mainnet-vault-block.json), [listed address result](rebuild/evidence/mainnet/mainnet-vault-listed-address.json) and [zero-address result](rebuild/evidence/mainnet/mainnet-vault-zero-address.json) are included in the research. This is a narrow eligibility-state observation; it does not establish actual deposit eligibility, completed onboarding, customer adoption or security of the entire vault.

## What this means for institutions

Before using a DeFi market, an institution needs to establish who can hold the asset, who can authorise or restrict transactions, which records an auditor can obtain and how an unmatched trade is cancelled. The [FATF’s July 2026 report](https://www.fatf-gafi.org/en/news/targeted-report-decentralised-finance-2026.html) also says institutions must meet applicable due-diligence and other FATF requirements, and refrain from interacting with arrangements where compliance cannot be achieved. The tested controls do not establish compliance with every applicable AML, securities or custody requirement.

## Sources

[FATF DeFi report, 21 July 2026](https://www.fatf-gafi.org/en/news/targeted-report-decentralised-finance-2026.html) · [MAS Project Guardian](https://www.mas.gov.sg/schemes-and-initiatives/project-guardian) · [Aave Horizon documentation](https://aave.com/docs/aave-v3/horizon) · [Rayls Private Network architecture](https://docs.rayls.com/docs/private-network-architecture?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) · [Enygma Public testnet guide](https://docs.rayls.com/docs/try-enygma-public-on-testnet?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor).

Research and sources as of 6 December 2026. See [reproduction instructions](rebuild/REPRODUCE.md), [claim ledger](rebuild/CLAIMS.md) and [evidence scope](rebuild/EVIDENCE-SCOPE.md). Run the [offline verifier](rebuild/verify_archive.py) to check the archived files and outcome counts; this is not live chain authentication.

Earlier 5 December governance-state evidence remains in the [original README](archive/README-2026-12-05.md) and [method archive](evidence/METHOD.md); it is a separate fixture and is not included in the 6 December transfer counts.
