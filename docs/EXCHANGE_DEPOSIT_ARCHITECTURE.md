# Exchange deposit architecture

**Status:** planned design for the global mainnet product. The current testnet app funds with a NEAR wallet `ft_transfer_call` and Meteor Wallet. This document is the baseline for later implementation.

Goal: a Binance, Bybit, or other exchange user can fund a Podlock order by withdrawing USDC or USDT on **NEAR**, without installing Meteor Wallet.

## Why a plain escrow address is not enough

NEAR fungible tokens have two common transfer methods:

| Method | What the sender does | What the receiver must support |
|---|---|---|
| `ft_transfer` | Sends tokens to an account id | Receiver must already be `storage_deposit`ed on that token |
| `ft_transfer_call` | Sends tokens and a `msg` | Receiver contract must implement `ft_on_transfer` |

The current Podlock contract funds a deal in `ft_on_transfer`. The token contract calls that hook only after `ft_transfer_call`. The `msg` is the deal id.

Exchange hot wallets usually withdraw with a simple transfer to a NEAR account. Many exchange UIs:

- Ask for a NEAR account id, not a contract `msg`.
- Do not call `ft_transfer_call`.
- Credit withdrawals from a shared hot wallet, so the on-chain `sender_id` / `payer` is the exchange, not the buyer.
- Refund a failed or returned withdrawal to that same hot wallet, or reject tokens sent back without the exchange's required memo or account format.

If Podlock treated the exchange hot wallet as the buyer, a timeout refund would pay Binance or Bybit, and the buyer might never see the funds.

## Design: per-order deposit address + QR

Each funded-intent order gets its own NEAR deposit account.

```
Buyer (exchange app)
  -> withdraw USDC/USDT on NEAR
  -> per-order deposit account  (QR + copyable address)
  -> watcher or deposit contract confirms token + exact amount
  -> escrow marks the deal Funded
  -> refunds later go to the buyer's captured refund address
```

Required UI on the pay page:

1. Token: USDC or USDT.
2. Network: **NEAR** only. Show a hard warning against Ethereum, Tron, BSC, and Base until Base is in scope.
3. Exact amount, including 6-decimal integer units in helper text.
4. Deposit address and QR.
5. Mandatory buyer refund address, validated as a NEAR account the buyer says they control.
6. Expiry: if the deposit window closes, sweep unmatched funds to the refund address, not to Podlock.

The QR encodes the deposit address (and token/network labels in the surrounding UI). Do not encode a seed phrase or private key.

## Buyer refund-address capture

Capture the refund address **before** showing the deposit QR.

Rules:

- Required for every order, including wallet-funded orders.
- Must be a NEAR account id the buyer controls. An exchange deposit address is not acceptable.
- Store it off-chain with the draft and, once the contract supports it, on-chain with the deal.
- Timeout refund, cancel, and dispute refund pay this address.
- Changing it after funding requires the same proof as the original buyer, and is frozen once a refund or payout starts.

The current contract sets `deal.payer` from `ft_on_transfer`'s `sender_id` and refunds that account. Mainnet work must stop using the exchange hot wallet as `payer` for refunds.

## How funds move after deposit

Two implementation options, in preference order:

1. **Deposit contract per order, or a factory that creates one.** The deposit account implements `ft_on_transfer` or watches `ft_transfer`, then calls escrow `ft_transfer_call` with the deal id. Keys for sweeping stay in a tightly scoped function-call key that can only fund that deal or refund the captured address.
2. **Named implicit account + watcher.** Simpler to demo, weaker custody story. If used, the watcher host still must not have a general spending key, and every sweep must be constrained.

Podlock servers may watch chain state. They must not become a custodial wallet that can pay any address.

Register `storage_deposit` on the USDC and USDT contracts for:

- the escrow contract
- each deposit account
- the seller payout account
- the buyer refund address

A missing storage registration is a common reason an exchange withdrawal appears to succeed in the exchange UI and then fails or sticks.

## Wallet path (kept)

Meteor Wallet and other NEAR wallets can still:

1. `create_deal` (buyer-held QR hash, as the current web flow already prefers).
2. `storage_deposit` if needed.
3. `ft_transfer_call` to the escrow with `msg = deal_id`.

Do not remove this path. Exchange deposit is an additional on-ramp, not a replacement.

## Notifications and share links

After the order exists, and again after funding:

- **Resend** sends transactional email to the seller and buyer: pay link, deposit status, release QR, and 4-digit PIN fallback.
- **WhatsApp:** `https://wa.me/?text=` plus a URL-encoded pay or release link. No WhatsApp Business API in v1.
- **Telegram:** `https://t.me/share/url?url=` plus the same link.

Google sign-in, when used to know where to email, requests `openid email profile` only. Do not request Gmail scopes. Do not read the user's mailbox.

The 4-digit PIN is a fallback presentation of the same one-time release secret. It is not a second way to pay twice. Hash the secret. Rate-limit PIN attempts. Expire the PIN with the QR.

## Security and edge-case checklist

- [ ] UI labels network = NEAR and token = native USDC or native USDT.
- [ ] Reject bridged USDC.e.
- [ ] Exact amount only. Overpay and underpay do not fund the deal; unmatched funds return to the buyer refund address.
- [ ] Wrong token on the deposit address is refundable and does not mark Funded.
- [ ] Deposit after the window refunds; it does not revive an expired order.
- [ ] Exchange `payer` is never the refund destination.
- [ ] Refund address is mandatory and re-shown before the QR.
- [ ] Escrow, deposit account, seller, and refund address are storage-registered on the token.
- [ ] One deposit address is never reused across orders.
- [ ] QR replay and PIN replay fail.
- [ ] Watcher or sweeper keys cannot call arbitrary `ft_transfer`.
- [ ] Agent and web servers hold no key that can move escrowed funds.
- [ ] Emails contain the pay or release link, never a seed phrase.
- [ ] PIN is not logged in analytics.
- [ ] `dry` vs `live` stays labelled if 1Click is used to reach NEAR from another chain.
- [ ] Mainnet hashes in the UI are real explorer links.

## Current code pointers

- Funding hook: `ft_on_transfer` in `contract/src/lib.rs`
- Wallet pay flow: `web/app/pay/[id]/page.tsx`
- Token config: `web/lib/config.ts`, `.env.example`
- Target product rules: [GLOBAL_MAINNET_SPEC.md](GLOBAL_MAINNET_SPEC.md)
