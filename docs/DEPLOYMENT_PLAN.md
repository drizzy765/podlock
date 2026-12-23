# Deployment plan (global mainnet)

**Status:** plan only. The live app is still https://podlock.vercel.app/ on NEAR testnet. Do not deploy mainnet from this foundation PR.

Follow this after the contract, deposit, and notification work in [GLOBAL_MAINNET_SPEC.md](GLOBAL_MAINNET_SPEC.md) is actually built and tested.

## 0. Preconditions

- `cargo test`, agent pytest, and `web` production build are green.
- Contract accepts native USDC and native USDT, or two clearly labelled deployments exist.
- Buyer refund address is captured and used for refunds.
- No server key can move escrowed funds except the constrained release/refund paths.
- Timi supplies mainnet account ids. Do not invent payout accounts.
- First live transfers are tiny and labelled. Never fake a mainnet hash.

Current testnet notes stay in [DEPLOYMENT.md](DEPLOYMENT.md) and [testnet_accounts.md](testnet_accounts.md).

## 1. NEAR mainnet contract

PowerShell: one command per line. No `&&`.

```powershell
cd contract
cargo build --target wasm32-unknown-unknown --release
```

Then, with a mainnet owner account Timi controls:

1. Create the contract account (human-readable `.near` name).
2. Deploy the wasm.
3. `storage_deposit` the contract on native USDC `17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1`.
4. `storage_deposit` the contract on USDT `usdt.tether-token.near`.
5. Initialize with the token account(s) and arbiter. Today's `new(usdc, arbiter)` takes one token; do not point that argument at USDT until the contract supports a second token.
6. Add the rider function-call key limited to `confirm_delivery` (`scripts/add-rider-key.ps1` is the testnet pattern).
7. Read `get_deal` from a NearBlocks mainnet URL and record the real deploy hash.

RPC: `https://rpc.mainnet.near.org`.

Keep a coffee-sized first deal (well under $1). Label the UI `live` and `mainnet`.

## 2. `.xyz` domain

Register a short `.xyz` name. Year-1 prices are often about $1–$3; confirm the registrar checkout before paying. Do not claim a specific name is owned until it is registered.

DNS checklist:

| Record | Purpose |
|---|---|
| `A` / `CNAME` for apex and `www` | Point the site at Vercel (or the chosen host) |
| Records from the Resend dashboard | SPF, DKIM, and return-path. Copy them exactly |
| `TXT` at `_dmarc` | Start with `v=DMARC1; p=none; rua=mailto:dmarcreports@yourdomain.xyz;` |

Resend notes (from https://resend.com/docs/add-a-domain and https://resend.com/docs/dashboard/domains/dmarc):

- Add the domain in Resend, pick a region, then copy the Records tab.
- Older domains often get SPF `TXT` + `MX`. Domains created after August 2026 may get `CNAME` records instead. Use whatever the dashboard shows.
- If a CNAME is proxied (Cloudflare orange cloud), verification fails. Set it to DNS only.
- Verification is often ~15 minutes and can take up to 72 hours.
- After SPF and DKIM pass, add DMARC. Tighten from `p=none` to `quarantine` or `reject` only after mail is passing.

`RESEND_FROM_EMAIL` must use the verified domain. `RESEND_API_KEY` stays in the host's secret store.

## 3. Google sign-in

- Create an OAuth client for the production `.xyz` origin and the localhost origin.
- Scopes: `openid email profile` only.
- Do not add Gmail, Drive, or contacts scopes.
- Store `GOOGLE_OAUTH_CLIENT_SECRET` on the server. Never put it in `NEXT_PUBLIC_*`.

## 4. Hosting checklist

**Web (Vercel or equivalent)**

- Node 20+ build: `npm ci` then `npm run build` in `web/`.
- Set `NEXT_PUBLIC_AGENT_URL`, `NEXT_PUBLIC_CONTRACT_ID`, `NEXT_PUBLIC_USDC_CONTRACT`, `NEXT_PUBLIC_USDT_CONTRACT`, `NEXT_PUBLIC_NETWORK=mainnet`, `NEXT_PUBLIC_APP_MODE`, `NEXT_PUBLIC_SITE_URL=https://yourdomain.xyz`.
- `NEXT_PUBLIC_*` is public. No secrets there.

**Agent (Render or equivalent)**

- Bind to `0.0.0.0:$PORT`.
- Filesystem is ephemeral. Put SQLite on a persistent disk or move drafts to a database before relying on restarts.
- Free web services spin down after idle time; expect a cold start.
- Set `TRUSTLOCK_ALLOWED_ORIGINS` to the `.xyz` origin and localhost. Never `*`.
- Set `NEAR_NETWORK=mainnet`, mainnet RPC, mainnet contract id, mainnet token ids.
- `TRUSTLOCK_APP_MODE=live` only when the UI labels mainnet.

**Email**

- Resend domain verified.
- Send a test release email to a real inbox and confirm SPF, DKIM, and DMARC pass.

## 5. Lean budget (Year 1, order of magnitude)

Confirm live prices before paying. These are planning ranges, not quotes.

| Item | Lean range |
|---|---|
| `.xyz` domain, Year 1 | about $1–$3 |
| Vercel hobby / equivalent | $0 to start |
| Render free or starter agent | $0 to low monthly |
| Resend free tier | $0 while volume is tiny |
| NEAR account + contract storage + gas | a few NEAR; confirm current storage staking |
| First mainnet deals | coffee-sized USDC or USDT, well under $1 each until the path is proven |

Do not buy ads, extra chains, or a WhatsApp Business API on this budget.

## 6. Go-live sequence

1. Testnet dress rehearsal of the new deposit + PIN + email path.
2. Mainnet deploy with empty deals.
3. One labelled coffee-sized USDC order, wallet-funded.
4. One labelled coffee-sized USDT order, wallet-funded.
5. One labelled coffee-sized exchange withdrawal to a per-order deposit address, with refund-address capture.
6. Only then open the public `.xyz` site.
7. Stop and write down any failed refund or stuck deposit before taking a real customer order.

## 7. Rollback

- Keep the testnet app up.
- If mainnet refunds mis-route, disable new deposits in the UI, leave the contract readable, and refund through the documented timeout path.
- Rotate any key that touched a host. Never paste it into chat or git.
