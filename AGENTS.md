# AGENTS.md

Instructions for coding agents (Cursor and similar) working on **Podlock**: a global, non-custodial crypto escrow on NEAR.

This file is the source of truth for scope. Older hackathon notes in `docs/architecture.md`, `docs/threat_model.md`, and `docs/design_direction.md` describe the **current testnet app**. When they disagree with this file or with `docs/GLOBAL_MAINNET_SPEC.md`, the global mainnet spec wins for new work.

## What this repo is now

Podlock (formerly TrustLock) locks **USDC or USDT on NEAR** until delivery is proven. It is a standalone crypto-native product. It is not bundled into ReplyCart or Sell-Safe.

**This checkout is a foundation baseline.** The running app is still the NEAR testnet USDC escrow. Do not pretend mainnet, USDT, exchange deposits, Google sign-in, Resend, or the 4-digit PIN are already shipped. Read the docs pack, keep existing tests green, and implement later in focused PRs.

## Global non-custodial rules

Do not reopen these without Timi:

1. **No fiat custody.** Podlock never holds bank balances, never takes a bank transfer, never runs cash-in or cash-out, and never treats a payment screenshot as funding. Settlement is a NEAR stablecoin transfer into escrow.
2. **No Gmail OAuth.** Google sign-in, when built, requests `openid email profile` only. Do not request Gmail, Drive, or any mailbox scope.
3. Release is a **one-time QR** (planned fallback: a 4-digit PIN delivered by email). An LLM opinion never releases funds.
4. The rider or release key can call **only** `confirm_delivery`.
5. The AI **never** holds a key that can move funds.
6. One-time QR, signed or pre-committed by the buyer. Replay is a hard fail.
7. Deadline with no release → refund to the captured **buyer refund address**, not blindly to an exchange hot wallet.
8. NEAR Intents / 1Click must support **real execution**, clearly labelled `dry` vs `live`. Quotes-only is not enough.
9. Mainnet work uses real hashes. A fake "mainnet" hash is cheating. Label every tiny live transfer.
10. v1 assets: native **USDC** and **USDT** on NEAR, plus native NEAR for gas and storage. Optional Base EVM expansion only after **10–20 real mainnet orders**.
11. Buyers must be able to fund from Binance, Bybit, or another exchange **without** being forced to install Meteor Wallet. That path needs a per-order deposit address, QR, and mandatory buyer refund-address capture. See `docs/EXCHANGE_DEPOSIT_ARCHITECTURE.md`.
12. Notifications: Resend transactional email, plus plain `wa.me` and Telegram share links. No WhatsApp Business API in v1.

## NEAR USDC / USDT conventions

Use native tokens only.

| Asset | Network | Account | Decimals |
|---|---|---|---|
| USDC | testnet (current app) | `3e2210e1184b45b64c8a434c0a7e7b23cc04ea7eb7a6c3c32520d03d4afcb8af` | 6 |
| USDC | mainnet | `17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1` | 6 |
| USDT | mainnet | `usdt.tether-token.near` | 6 |

- Circle: https://developers.circle.com/stablecoins/usdc-contract-addresses
- Tether: https://tether.to/supported-protocols/ (`usdt.tether-token.near`)
- Reject bridged USDC.e `a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.factory.bridge.near`.
- NEP-141: `storage_deposit` before a receive, `ft_transfer` with 1 yoctoNEAR, `ft_transfer_call` when the receiver must run `ft_on_transfer`.
- The current contract stores one token in the field `usdc` and rejects any other predecessor with `ERR_BAD_TOKEN`. USDT needs a later contract change. Do not rename `TRUSTLOCK_*` identifiers to get there.
- Amounts are integer base units (1 USDC = `1000000`).

## Legacy identifiers (do not rename)

The project was TrustLock before it became Podlock: `TRUSTLOCK_*` env vars, `trustlock-v2-timi.testnet` and `trustlock-timi.testnet`, the browser storage keys `trustlock:*`, the wallet app key `"trustlock"`, the NEP-413 recipient `trustlock-agent`, the `X-TrustLock-Auth` header, the crate names, and the deploy URLs.

## Repo map

```
contract/     Rust near-sdk escrow. src/lib.rs state machine. tests/security_review.rs and tests/workspaces.rs.
mock-ft/      Test-only NEP-141 token for sandbox tests.
agent/        FastAPI deal agent. Holds no fund-moving key.
tests/        Agent pytest suite.
web/          Next.js app: /, /seller/onboard, /pay, /pay/[id], /scan, /dashboard.
scripts/      Testnet deploy and rider-key helpers. PowerShell and bash.
docs/         Current testnet docs plus the global mainnet foundation pack:
              GLOBAL_MAINNET_SPEC.md
              EXCHANGE_DEPOSIT_ARCHITECTURE.md
              DEPLOYMENT_PLAN.md
              DESIGN_BRIEF.md
              LAUNCH_AND_GROWTH.md
AGENTS.md     This file.
.env.example  Public testnet defaults plus planned mainnet/notification keys.
```

Current testnet architecture: `docs/architecture.md`, `docs/api.md`, `docs/end_to_end_flow.md`.
Mainnet target: `docs/GLOBAL_MAINNET_SPEC.md`.

## Person

- **Timi** (Agoro Oluwatimilehin) — AI/ML engineer, Lagos. Deal agent, receipt check, demo, X post, submission. Never call him a student.

The team is Timi (drizzy765), Brayan Sorgho (Sorghobrayan-dotcom) and Ajiboye Toluwalase (metrosmash). Do not add or remove teammates; owners are listed in the README.

## Security

- Never commit `.env`, seed phrases, private keys, JWT partner tokens, Resend keys, Google client secrets, or `.near-credentials`.
- `.gitignore` covers those paths. Only `.env.example` belongs in git.
- Never print a secret. If a command would dump `NEAR_PRIVATE_KEY`, refuse and use a file the user keeps locally.
- Never request mainnet funds larger than a "coffee" test (well under $1 USDC or USDT) unless Timi explicitly asks for a labelled larger transfer.
- Never invent a payout account. Timi supplies `TRUSTLOCK_SELLER_ACCOUNT` and friends.
- Function-call keys: follow https://docs.near.org/protocol/accounts-contracts/access-keys
- Do not add a `website` field to any hackathon submission payload. Do not POST an application unless Timi explicitly says to submit that payload.

## Build, test and run

Verified commands for the current testnet app. Keep these green.

| What | Command | Expected |
|---|---|---|
| Contract tests (Rust stable >= 1.88, `rustup target add wasm32-unknown-unknown`) | `cd contract` then `cargo test` (Linux, if OpenSSL isn't found: `OPENSSL_LIB_DIR=/usr/lib/x86_64-linux-gnu OPENSSL_INCLUDE_DIR=/usr/include`) | 34 + 8 + 14 passed, 1 ignored (S15, slow) |
| Agent tests (Python 3.11+) | `cd agent` then venv, `pip install -r requirements-dev.txt`, `python -m pytest ../tests -q` | 288 passed |
| Web build (Node 20+) | `cd web` then `npm ci` then `npm run build` | production build succeeds |
| Run agent | copy `.env.example` to `.env`, then `cd agent` and `uvicorn app.main:app --port 8080` | `GET /health` returns `{"ok":true,...}` |
| Run web | `cd web`, set `NEXT_PUBLIC_AGENT_URL=http://localhost:8080` in `.env.local`, `npm run dev` | http://localhost:3000 |

## PowerShell first

This laptop is Windows + PowerShell and it is slow. One command per line. Do not use `&&`.

```powershell
# contract (once rustup is installed)
cd contract
cargo test -q

# agent
cd agent
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pytest ../tests -q

# web
cd web
npm install
npm run dev
```

PowerShell 5 often breaks on `&&`. Use separate lines. Do not assume WSL, Docker Desktop, or a fast linker. `cargo` builds will be slow. Keep the contract small, avoid extra crates, and do not add WASM pipelines that need nightly unless `near-sdk` requires them.

`scripts/make.ps1` mirrors common targets.

## Current testnet state machine (already built)

`Created → Funded → Released | Refunded | Disputed`

- `create_deal`, `ft_on_transfer`, `confirm_delivery`, `claim_timeout_refund_for`, `open_dispute`, `resolve_dispute`, `claim_dispute_timeout_refund`
- Promise + callback with rollback
- Rider key restriction, QR replay, double release, timeout refund covered by workspaces tests

Do not start with Next.js visual polish. Judges and later reviewers look at whether `cargo test` and the README agree.

## Implementation order for later PRs

1. Keep this foundation pack accurate.
2. Contract: allow USDC **or** USDT; capture buyer refund address; keep non-custodial payouts.
3. Per-order deposit address + QR for exchange withdrawals.
4. Google sign-in (`openid email profile` only), Resend email of release QR + 4-digit PIN, `wa.me` and Telegram links.
5. `.xyz` domain, hosting, labelled tiny mainnet transfers.
6. First 10–20 real mainnet orders. Only then consider Base EVM.

## Style

- Rust: no `unwrap` on user input; `require!` / `env::panic_str` with a clear code (`ERR_REPLAYED_QR`, `ERR_NOT_RIDER`, `ERR_ALREADY_RELEASED`, `ERR_NOT_EXPIRED`).
- Python: FastAPI, type hints, no hidden key loading from random files.
- TypeScript: App Router, no secrets in client bundles (`NEXT_PUBLIC_*` is public).

## Out of scope for v1

- Fiat custody, bank transfer confirmation, naira receipt checking as a funding path, CBN or money-transmission flows.
- Gmail OAuth or reading a user's mailbox.
- Bundling Podlock into ReplyCart or Sell-Safe.
- Production WhatsApp Business API. Share links (`wa.me`) are enough.
- Base EVM before 10–20 real NEAR mainnet orders.
- Bridged USDC.e.
- Replacing on-chain release with "ask a model whether this looks delivered."
