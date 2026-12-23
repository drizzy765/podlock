# Design brief

**Status:** brief for later UI work and for design tools (Recraft, Canva, Google Stitch). The current web app is the hackathon testnet UI. This brief describes the global mainnet product.

Honesty rule: no fake stats, no fake partner logos, no fake testimonials, no claim of mainnet volume until it is true.

## Brand

- **Name:** Podlock. Wordmark stays Podlock. Legacy `trustlock-*` asset filenames can remain until a dedicated brand PR.
- **One-liner:** Non-custodial USDC and USDT escrow on NEAR. Funds release when delivery is proven.
- **Audience:** global crypto P2P traders, freelancers, OTC counterparties, and small sellers who already chat on WhatsApp, Telegram, X, or email.
- **Tone:** calm, exact, crypto-native. A vault, not a casino, and not a bank.
- **Must remember:** Podlock never holds fiat. The AI never holds the keys. The chain holds the tokens.

## Logo brief (Recraft, Canva, or similar)

Ask the tool for a simple escrow mark, not a mascot.

- Subject: a lock or vault mark that can sit at 24 px in a nav and 512 px as an app icon.
- Style: geometric, high contrast, works on near-black `#0B0C0B` and on off-white.
- Color: one accent for **locked** (amber), one for **released** (green). Do not use color as decoration.
- Avoid: national flags, naira or other fiat symbols, bank columns, cartoon riders, chain-link clichés piled on top of each other.
- Deliverables: SVG wordmark, SVG mark, 192 and 512 PNG icons, dark and light versions.
- Do not copy another wallet or exchange logo.

## Type and UI system (Google Stitch)

- Sans: Geist. Mono: Geist Mono for account ids, amounts, hashes, deposit addresses.
- Dark canvas, hairline borders, large plain headlines.
- Mobile first. Deposit QR and copy buttons must work on a phone next to an exchange app.
- Every on-chain fact gets a copy button and an explorer link.
- Mode badges stay visible: `demo` / `dry` / `live`, and `testnet` / `mainnet`.

## Screen-by-screen

### Landing `/`

- Headline about global non-custodial escrow, USDC and USDT, release on proof.
- Three steps: create order, buyer deposits, release QR pays the seller.
- No Africa-only or bank-transfer framing.
- Primary CTA: Create an order. Secondary: How escrow works.

### Sign in

- Google button. Scopes shown as email and profile only.
- Optional NEAR wallet connect for users who already have Meteor or another wallet.
- No Gmail permission screen.

### Seller: create order `/seller/onboard`

- Item or milestone, USDC or USDT, amount, deadline, optional rider.
- Output: share link, copy button, `wa.me` button, Telegram button, email field.
- No local-currency cash price as the settlement amount.

### Buyer: pay `/pay/[id]`

- Order summary, token, exact amount, network = NEAR.
- **Refund address** field, required, with a warning not to paste an exchange deposit address.
- Two funding tabs:
  - **Exchange:** per-order deposit address, QR, copy, exact-amount warning.
  - **NEAR wallet:** existing `ft_transfer_call` path.
- After funding: status Locked, explorer link, release QR, 4-digit PIN fallback.

### Release `/scan` and buyer confirm

- Camera scan, photo upload, paste, and PIN entry.
- Success: Released, payout hash.
- Replay: clear error, no second payout.

### History `/dashboard`

- Deals read from chain: Created, Funded, Released, Refunded, Disputed.
- Mainnet vs testnet label.

### Email (Resend)

- Short transactional messages: pay link, deposit received, release QR + PIN, refund sent.
- No marketing blast in v1.

## Empty, error, and edge states to design

- Wrong network selected on the exchange.
- Underpay / overpay.
- Missing refund address.
- Deposit window expired.
- PIN locked after too many attempts.
- Testnet banner so nobody mistakes play money for mainnet.

## Out of scope for the first visual pass

- Base EVM screens.
- Fiat on-ramp widgets.
- WhatsApp Business chat UI.
- Rebranding ReplyCart or Sell-Safe.
