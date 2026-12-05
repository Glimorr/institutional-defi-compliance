# How can institutions use DeFi and stay compliant?

Financial institutions can use decentralized finance (DeFi) by checking who can take part, restricting regulated assets, monitoring transactions and keeping records for auditors ([FATF, July 2026](https://www.fatf-gafi.org/en/publications/Virtualassets/targeted-report-decentralised-finance-2026.html)). [Project Guardian](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live) tested controlled participation, [Aave Horizon](https://aave.com/docs/aave-v3/horizon) uses issuer-approved collateral, and [Rayls Sovereign](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) provides a documented route from institutional ledgers to the Public Chain; each institution still needs to meet the rules that apply to it.

## Three approaches to institutional DeFi

The table compares where each model places its controls and what its sources establish, as of December 5, 2026.

| Project | Use case | Where the control sits | Status |
| --- | --- | --- | --- |
| [MAS Project Guardian](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live) | Wholesale FX and government bonds; [live FX on Polygon](https://www.jpmorgan.com/insights/payments/blockchain-digital-assets/institutional-defi) | Verified participation | Nov 2, 2022: live FX trade; simulated bond exercise |
| [Aave Horizon](https://aave.com/blog/horizon-launch) | Ethereum lending against tokenized real-world assets | Issuer-defined collateral eligibility; open stablecoin liquidity | Launched market; adoption not measured here |
| [Rayls Sovereign](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) | Institutional ledger with a documented public-chain route | Documented participant governance | Architecture and local governance-state research, not proof of production deployment |

![Three institutional DeFi approaches: Project Guardian, Aave Horizon and Rayls Sovereign.](media/02-institutional-models.png)

[![Watch the educational film: institutional DeFi and compliance.](media/education-youtube-thumbnail.jpg)](https://www.youtube.com/watch?v=akO1uapj9go)

[Watch the educational film on YouTube (2:59).](https://www.youtube.com/watch?v=akO1uapj9go)

## Where compliance controls sit

Before using DeFi, a bank needs to decide which participants, assets and applications it can accept. It also needs a way to monitor transactions and keep records for review. The [FATF 2026 report](https://www.fatf-gafi.org/en/publications/Virtualassets/targeted-report-decentralised-finance-2026.html) discusses financial-crime risks in DeFi. Its guidance does not determine whether an individual transaction meets local law.

Project Guardian's first pilot included a live cross-currency trade in tokenized deposits and a simulated government bond exercise ([MAS, November 2, 2022](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live)). [J.P. Morgan](https://www.jpmorgan.com/insights/payments/blockchain-digital-assets/institutional-defi) identifies Polygon as the network used for its live FX trade. [DBS](https://www.dbs.com/newsroom/DBS_One_of_the_first_banks_globally_to_adopt_DeFi_protocols_to_carry_out_foreign_exchange_and_government_securities_transactions) describes the pilot's permissioned liquidity pools on a public blockchain. [Aave Horizon's documentation](https://aave.com/docs/aave-v3/horizon) describes permissioned collateral and open stablecoin liquidity in the same lending market. Rayls documents a route connecting a Sovereign ledger to the Public Chain. In [Aave Horizon](https://aave.com/docs/aave-v3/horizon), the asset issuer sets eligibility requirements, including identity and compliance checks where applicable. The [documented Rayls route](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor) requires a registered caller for transfer initiation. A bank needs to review the controls in its intended deployment and the destination application.

## What the local Rayls test found

A participant's eligibility can change after onboarding. The local study asked whether one address pair could change status while the comparison pairs kept their expected states. On December 5, 2026, the local study used the [native Rayls governance source](https://github.com/raylsnetwork/rayls-sovereign-contracts/tree/ed8863885c8ed5d5d317d47a34c063907192687a), version 2.6.3-nightly.2, in a local Foundry fixture with a mocked authority, two synthetic participants and three address pairs ([method](evidence/METHOD.md)).

| Observed stage | Pair A1 | Pair A2 | Pair B1 |
| --- | --- | --- | --- |
| Initial | Pending | Pending | Pending |
| Approval | Approved | Pending | Approved |
| Rejection | Rejected | Pending | Approved |
| Reapproval | Approved | Pending | Approved |

After the approval stage, A1 was rejected and approved again. A2 stayed pending, while B1 remained approved. The [first run](evidence/run-1-excerpt.txt) compiled 445 files and passed 18 existing upstream tests and one original test. The [second run](evidence/run-2-excerpt.txt) repeated the same original test successfully using cached compilation. See the [recorded observations](evidence/observed-results.json) and [method and scope](evidence/METHOD.md).

![Observed eligibility states at four stages in the local fixture.](media/05-observed-governance-results.png)

The test measured recorded governance states in a local environment with a mocked authority. It did not execute a bridge or a lending transaction, verify real identities or establish production compliance. The second run was a local repeat, not independent replication.

[![Watch the local governance research film.](media/research-youtube-thumbnail.jpg)](https://www.youtube.com/watch?v=Qx4XNZ_c67U)

[Watch the local research film on YouTube (2:46).](https://www.youtube.com/watch?v=Qx4XNZ_c67U)

## Explore the interactive study

[The Compliance Journey](https://glimorr.github.io/institutional-defi-compliance/) follows an illustrative institutional record through the control stages and replays the four observed local governance states. It includes the two published films and links to the recorded evidence. The illustrations are conceptual, not live transaction footage.

## Evidence integrity

Run `python3 verify_evidence.py` to check the published evidence files and recorded summary. This checks the archive, not runtime behavior. The [method note](evidence/METHOD.md) explains what is and is not available for reproduction in this release.

## What institutions should review

The local result gives institutions a specific question to ask before using DeFi: how is recorded eligibility updated when an approval decision changes? Before using the intended deployment, an institution should check how its rules are enforced, who reviews transactions and what records auditors can inspect. A technical approval alone does not establish legal compliance.

## Diagrams

[Institutional review framework](media/01-compliance-framework.png) · [Rayls architecture](media/03-rayls-architecture.png) · [Local study design](media/04-local-study-design.png) · [Evidence boundaries](media/06-evidence-boundaries.png)

## Sources

- [FATF: Targeted Report on Regulatory Challenges from Decentralised Finance, July 21, 2026](https://www.fatf-gafi.org/en/publications/Virtualassets/targeted-report-decentralised-finance-2026.html)
- [MAS: First industry pilot, November 2, 2022](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live)
- [J.P. Morgan: Project Guardian live FX trade](https://www.jpmorgan.com/insights/payments/blockchain-digital-assets/institutional-defi)
- [DBS: Project Guardian pilot](https://www.dbs.com/newsroom/DBS_One_of_the_first_banks_globally_to_adopt_DeFi_protocols_to_carry_out_foreign_exchange_and_government_securities_transactions)
- [Aave Horizon market documentation](https://aave.com/docs/aave-v3/horizon)
- [Rayls Sovereign to Public Chain documentation](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain?utm_source=github&utm_medium=community&utm_campaign=the_rail&utm_content=glimor)
- [Pinned Rayls Sovereign contract source](https://github.com/raylsnetwork/rayls-sovereign-contracts/tree/ed8863885c8ed5d5d317d47a34c063907192687a)

Independent community research note. Not an official Rayls publication, financial advice or a legal compliance determination.
