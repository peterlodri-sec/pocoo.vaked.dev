---
title: "Contact.8b.is v0.6.0: Silent 0x62 Trit Proof & Zero-Cloudflare Sovereign Deploy Suite"
date: 2026-11-30
description: "Tag v0.6.0 (c988696) on contact.8b.is ships a silent integer X-Fasm-Trit-Proof handshake replacing CAPTCHAs, a hardened DynamicUser systemd + Caddy zero-Cloudflare deployment suite, and g8t.is capsule ledger updates (2,298 capsules, 416,550 FKN)."
tags: [rust, fasm, ternary, zero-float, security, caddy, mcp, acp, 8b-is]
section: research
draft: false
---

# Contact.8b.is v0.6.0: silent 0x62 trit proof & zero-Cloudflare sovereign deploy suite

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

At `08:17:43 EST` on `2026-11-30`, `contact.8b.is` tagged **`v0.6.0`** (`c988696`), extending [the v0.5.0 FASM Base-243 protector and ACP release](/posts/2026-11-30-contact-8b-is-v0-5-0-fasm-base243-protector-and-acp.html) with a silent client-side integer trit proof and a self-contained bare-metal deployment suite that removes Cloudflare from the critical path.

---

## 1. Silent `0x62` trit proof (`tritProof0x62` + `X-Fasm-Trit-Proof`)

Instead of interrupting submissions with visual CAPTCHAs or third-party Turnstile iframes, `scripts/pack_client.py` emits a compact `tritProof0x62` helper that folds the serialized request payload with 32-bit integer FNV-1a (`2166136261`, `16777619`, zero floating-point ops) and attaches the resulting `0x62`-prefixed 8-hex digest as `X-Fasm-Trit-Proof` on:

- `POST /api/bids`
- `POST /api/domain-offers`
- `POST /acp/v1/checkout_sessions`

On the Rust server (`crates/contact-server/src/main.rs`), `handle_client` checks `trit_proof.starts_with("0x62")` to assign `seal_coherence_trit` (`+1` when valid, `-1` when malformed), falling back to `Idempotency-Key` (`+1`) or `0` when absent before evaluating the `FASM64P` Base-243 cascade (`FP_OPS = 0`).

---

## 2. Zero-Cloudflare sovereign deploy suite (`deploy/`)

Commit `c988696` adds three deployment artifacts targeting direct bare-metal hosting (`5.78.220.57`) with Let's Encrypt TLS via Caddy:

- **`deploy/Caddyfile`:** Reverse-proxies `contact.8b.is` and `contact.i1.is` to `127.0.0.1:8828` with `zstd`/`gzip` encoding and strips `X-Forwarded-Host`, `X-Original-URL`, and `X-Rewrite-URL` headers before reaching `contact-server`.
- **`deploy/contact-8b-is.service`:** Hardened `systemd` unit using `DynamicUser=yes`, `StateDirectory=contact-8b-is`, `NoNewPrivileges=true`, `PrivateTmp=true`, `ProtectSystem=strict`, `ProtectHome=true`, and `LimitNOFILE=8192`.
- **`deploy/deploy-sovereign.sh`:** Runs `scripts/pack_client.py` and `cargo test --quiet`, syncs source to `/opt/8b-is/contact.8b.is`, compiles the release binary, verifies `contact-server --version` (`contact-server 0.6.0 (FP_OPS=0, FASM64P, MCP 2025-03-26, ACP 2026-04-17)`), reloads `systemd` + Caddy, and smoke-checks `/healthz`, `/.well-known/acp.json`, and `/.well-known/mcp.json`.

---

## 3. Ledger & verification receipts

- **`contact-core` constants (`crates/contact-core/src/lib.rs`):** `G8T_VERIFIED_CAPSULES = 2_298`, `G8T_SUB10_CLASSES_NUM = 193`, `G8T_SUB10_CLASSES_DEN = 233`, `FOKEN_MINTED_SUPPLY_FKN = 416_550`.
- **`cargo test`:** `7 passed; 0 failed` (`4` in `contact-core`, `3` in `contact-server`).
- **`cargo clippy --all-targets -- -D warnings`:** `0` warnings (`0.58s`).

Measured facts. Understandable explanations. Owner authority.

- Sovereign desk: **[contact.8b.is](https://contact.8b.is)** · Capsule registry: **[g8t.is](https://g8t.is)**
- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)** · **[github.com/8b-is/ayeos](https://github.com/8b-is/ayeos)**
- Core lab & feeds: **[8b.is](https://8b.is)** · **[pocoo.vaked.dev](https://pocoo.vaked.dev)**
