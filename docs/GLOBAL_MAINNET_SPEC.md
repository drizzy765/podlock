# Podlock global mainnet spec

**Status:** foundation spec. The running app is still NEAR testnet USDC. Nothing in this file is a claim that mainnet features are already shipped.

**Product:** Podlock is a global, non-custodial crypto escrow on NEAR. A buyer locks USDC or USDT. The contract pays the seller when delivery is proven, or refunds the buyer when the deadline passes.

**Standalone:** Podlock is not a feature inside ReplyCart or Sell-Safe.

## Why this pivot

The hackathon build framed Podlock as pay-on-delivery for African social commerce, with local-currency display and a naira receipt checker. The mainnet product drops that framing.

- Users anywhere can escrow a crypto deal, freelance milestone, or OTC transfer.
- Podlock never holds fiat, never takes a bank transfer, and never offers cash-in or cash-out.
- Settlement is native USDC or USDT on NEAR. Native NEAR is used for gas and storage.
- Optional Base EVM support waits until 10–20 real NEAR mainnet orders have completed.

This keeps the product crypto-native and avoids fiat custody.

## Non-negotiable rules

1. Non-custodial escrow. The contract holds the tokens. Podlock servers never hold user funds.
2. The AI agent never holds a key that can move funds.
3. Release is a one-time QR. A 4-digit PIN is the planned fallback when a camera scan is awkward. Replay fails.
4. Google sign-in uses `openid email profile` only. No Gmail OAuth.
5. Buyer refund address is mandatory before funding, especially for exchange deposits.
6. `dry` vs `live` labels stay honest. A fake mainnet hash is cheating.
7. No WhatsApp Business API in v1. Use `wa.me` and Telegram share links.

## Assets (v1)

| Asset | Use | Mainnet account |
|---|---|---|
| USDC | Escrow | `17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1` |
| USDT | Escrow | `usdt.tether-token.near` |
| NEAR | Gas, storage, account creation | native |

Both stables use 6 decimals. Bridged USDC.e is out of scope.

The current contract (`contract/src/lib.rs`) is initialized with a single token field named `usdc` and funds only through that token's `ft_on_transfer`. USDT support is a later contract change, not a config flip.

## Actors

| Actor | What they do |
|---|---|
| Seller | Creates the order, shares the pay link, delivers the goods or work, receives USDC or USDT on release |
| Buyer | Captures a refund address, funds escrow, holds the release QR and PIN |
| Rider or courier (optional) | Scans the one-time QR to confirm physical delivery |
| Arbiter | Resolves a dispute. Manual in v1 |
| Agent | Drafts terms. Cannot sign a payout |

A rider is optional. Digital goods and freelance work can release when the buyer confirms receipt.

## User flows

### 1. Order creation

1. Seller opens Podlock, signs in (Google `openid email profile`, or a NEAR wallet).
2. Seller enters item or milestone, token (USDC or USDT), amount, deadline, and optional rider.
3. Podlock stores an unsigned draft and returns a shareable `/pay/...` link.
4. Seller shares the link by copy, Resend email, `wa.me`, or Telegram. No funds move.

### 2. Exchange deposit (Binance, Bybit, and similar)

Most buyers already hold stables on an exchange. They should not be forced to install Meteor Wallet.

1. Buyer opens the pay link.
2. Buyer enters a **refund address they control** (NEAR account or implicit account). This is mandatory.
3. Podlock shows a **per-order deposit address** and QR for the chosen token on **NEAR**.
4. Buyer withdraws the exact amount from the exchange to that address, network = NEAR.
5. A watcher or the deposit account credits escrow only when token, amount, and order match.
6. Buyer receives the release QR and 4-digit PIN by email, and can also open them on the pay page.

Details and failure modes: [EXCHANGE_DEPOSIT_ARCHITECTURE.md](EXCHANGE_DEPOSIT_ARCHITECTURE.md).

Wallet users may still fund with `ft_transfer_call` from Meteor or another NEAR wallet. That path stays available.

### 3. Release QR + 4-digit PIN

1. After funding, the buyer sees a one-time QR. The chain stores only a hash.
2. Resend emails the seller and buyer the release instructions. The PIN is a fallback for the same one-time secret, not a second independent release.
3. On delivery, the buyer shows the QR, or reads the PIN if scanning fails.
4. Rider or buyer submits the secret. `confirm_delivery` (or buyer `confirm_receipt`) pays the seller.
5. A second use of the same QR or PIN fails.

The current testnet UI already generates a buyer-side QR secret in `web/app/pay/[id]/page.tsx`. PIN, email, and exchange funding are planned.

### 4. Dispute and refund

1. Either party can open a dispute while the deal is funded. Payout freezes.
2. Arbiter releases to the seller or refunds the buyer.
3. If nobody acts, the buyer can claim a dispute-timeout refund after the window (7 days in the current contract).
4. If the deadline passes with no release and no dispute, anyone can trigger the timeout refund.
5. Refunds go to the **captured buyer refund address**. They must not default to an exchange hot wallet that the buyer cannot spend from.

The current contract refunds `payer`, the account that called `ft_on_transfer`. That is unsafe for exchange withdrawals, which is why refund-address capture is mandatory in the mainnet design.

## Current code vs this spec

| Area | Current testnet app | Mainnet target |
|---|---|---|
| Network | `testnet` | `mainnet` |
| Token | Circle testnet USDC | Native USDC and USDT |
| Funding | Wallet `ft_transfer_call` | Wallet path plus per-order deposit address |
| Release | One-time QR, rider scan or buyer confirm | Same, plus 4-digit PIN fallback |
| Identity | Meteor Wallet / NEAR accounts | Google sign-in plus optional wallet |
| Notify | Shareable link | Resend email, `wa.me`, Telegram |
| Fiat | Legacy local-currency display and naira receipt checker still in the tree | No fiat custody, no receipt-as-funding |
| Hosting | podlock.vercel.app, Render agent | `.xyz` domain, Vercel (or equivalent), Resend DNS |

Keep `cargo test`, agent pytest, and `npm run build` green while later PRs close this gap.

## v1 cut list

Ship later, not in the foundation PR:

- Multi-token contract (USDC and USDT)
- Per-order deposit accounts and watcher
- Buyer refund-address capture
- 4-digit PIN
- Google sign-in
- Resend email
- `.xyz` domain and production DNS
- Mainnet deploy and labelled tiny live transfers

Out of v1 entirely:

- Fiat on-ramp, off-ramp, or bank confirmation
- Gmail OAuth
- WhatsApp Business API
- Base EVM
- Bridged USDC.e
- In-app custodial balances
- Automatic dispute AI

## Related docs

- [EXCHANGE_DEPOSIT_ARCHITECTURE.md](EXCHANGE_DEPOSIT_ARCHITECTURE.md)
- [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md)
- [DESIGN_BRIEF.md](DESIGN_BRIEF.md)
- [LAUNCH_AND_GROWTH.md](LAUNCH_AND_GROWTH.md)
- Current testnet architecture: [architecture.md](architecture.md)
