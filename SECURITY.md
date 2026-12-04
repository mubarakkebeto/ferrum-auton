# Security Policy

Ferrum Auton is built to be independent and impenetrable: no single key,
host, or person can seize, censor, or drain it.

## Reporting a vulnerability
Open a private security advisory on GitHub (Security → Advisories) or an
issue titled "SECURITY" without exploit details. Do not post exploit
details publicly before a fix ships.

## Security posture
- **Fail closed:** every unverifiable or unfinished contract path reverts.
- **No backdoors:** no admin keys, no upgrade proxy, no hidden functions.
- **Multisig ownership:** 3-of-5 with two-step transfer (see
  `docs/multisig-plan.md`). No mainnet deployment before an independent audit.
- **Code access:** branch protection requires CI to pass; Dependabot
  alerts and automated security fixes are enabled; secret scanning with
  push protection is enabled on the public repository.
- **Secrets:** private keys and credentials never enter this repository.
  `.gitignore` blocks `*.key`, `.env`, and build artifacts. Local secret
  files can be encrypted at rest with `tools/vault.py` (AES-256-GCM).
- **Domain:** DNSSEC-signed, CAA-restricted certificate issuance, DMARC
  monitoring, HTTPS enforced.

## Scope
The Arbitrum Sepolia testnet deployment holds no real value. Mainnet
remains undeployed until the ZK verifier is implemented and audited.
