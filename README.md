# How can institutions use DeFi and stay compliant?

Financial institutions can use decentralized finance (DeFi) with verified participants, controls over regulated assets, transaction monitoring and records available for audit ([FATF, July 2026](https://www.fatf-gafi.org/en/publications/Virtualassets/targeted-report-decentralised-finance-2026.html)). [Project Guardian](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live), [Aave Horizon](https://aave.com/docs/aave-v3/horizon) and [Rayls Sovereign](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain) illustrate different ways to place eligibility controls around financial activity; institutions must still assess the applicable legal requirements and risks.

## Three approaches to institutional DeFi

Examples and source-defined status as of December 5, 2026.

| Project | Infrastructure and use case | Control boundary | Status |
| --- | --- | --- | --- |
| [MAS Project Guardian](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live) | Wholesale funding, foreign exchange and bonds | Verified participation | Live pilot trades announced November 2, 2022 |
| [Aave Horizon](https://aave.com/blog/horizon-launch) | Ethereum lending against tokenized real-world assets | Issuer-defined collateral eligibility; open stablecoin liquidity | Launched market; adoption not measured here |
| [Rayls Sovereign](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain) | Institutional ledger with a documented public-chain route | Documented participant governance | Architecture and local governance-state research, not proof of production deployment |

![Three institutional DeFi approaches: Project Guardian, Aave Horizon and Rayls Sovereign.](media/02-institutional-models.png)

## Where compliance controls sit

A bank needs to consider who may participate, which assets and applications it can use, how it will monitor activity and how it will keep records for review. The [FATF 2026 report](https://www.fatf-gafi.org/en/publications/Virtualassets/targeted-report-decentralised-finance-2026.html) provides regulatory context for assessing financial-crime risks in DeFi. It does not establish that any individual transaction meets local law.

Project Guardian demonstrates controlled institutional experimentation. [Aave Horizon's documentation](https://aave.com/docs/aave-v3/horizon) describes permissioned collateral and open stablecoin liquidity in the same lending market. Rayls documents a route connecting a Sovereign ledger to the Public Chain. These models put eligibility controls in different places; a bank needs to assess the actual deployment and destination application.

## Original local research: eligibility over time

The research used the [native Rayls governance source](https://github.com/raylsnetwork/rayls-sovereign-contracts/tree/ed8863885c8ed5d5d317d47a34c063907192687a), version 2.6.3-nightly.2, in a local Foundry fixture with a mocked authority and synthetic participants.

| Observed stage | Pair A1 | Pair A2 | Pair B1 |
| --- | --- | --- | --- |
| Initial | Pending | Pending | Pending |
| Approval | Approved | Pending | Approved |
| Rejection | Rejected | Pending | Approved |
| Reapproval | Approved | Pending | Approved |

The selected pair changed status while the comparison pairs retained their expected states. The first execution compiled 445 files and passed 18 existing upstream tests and one original test. The same original test passed a second time with cached compilation. See [recorded observations](evidence/observed-results.json), [first log excerpt](evidence/run-1-excerpt.txt), [second log excerpt](evidence/run-2-excerpt.txt) and [method and scope](evidence/METHOD.md).

![Observed eligibility states at four stages in the local fixture.](media/05-observed-governance-results.png)

This is a local governance-state observation. It did not execute a bridge or a lending transaction, verify real identities or establish production compliance. Repeating one test is not external independent replication.

## Evidence integrity

Run `python3 verify_evidence.py` to check the published evidence files and recorded summary. This checks the archive, not runtime behavior. The [method note](evidence/METHOD.md) explains what is and is not available for reproduction in this release.

## What institutions should review

The practical question is where a control is enforced and who is responsible for maintaining it. Eligibility is one part of institutional DeFi. Legal assessment, financial-crime controls, monitoring and oversight remain separate responsibilities. A technical approval alone does not establish compliance.

## Additional illustrations

[Institutional review framework](media/01-compliance-framework.png) · [Rayls architecture](media/03-rayls-architecture.png) · [Local study design](media/04-local-study-design.png) · [Evidence boundaries](media/06-evidence-boundaries.png)

## Sources

- [FATF: Targeted Report on Regulatory Challenges from Decentralised Finance, July 21, 2026](https://www.fatf-gafi.org/en/publications/Virtualassets/targeted-report-decentralised-finance-2026.html)
- [MAS: First industry pilot, November 2, 2022](https://www.mas.gov.sg/news/media-releases/2022/first-industry-pilot-for-digital-asset-and-decentralised-finance-goes-live)
- [Aave Horizon market documentation](https://aave.com/docs/aave-v3/horizon)
- [Rayls Sovereign to Public Chain documentation](https://docs.rayls.com/docs/connecting-rayls-sovereign-to-the-public-chain)
- [Pinned Rayls Sovereign contract source](https://github.com/raylsnetwork/rayls-sovereign-contracts/tree/ed8863885c8ed5d5d317d47a34c063907192687a)

Independent community research note. Not an official Rayls publication, financial advice or a legal compliance determination.
