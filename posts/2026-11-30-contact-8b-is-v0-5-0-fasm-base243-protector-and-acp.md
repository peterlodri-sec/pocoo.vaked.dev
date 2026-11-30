---
title: "Contact.8b.is v0.5.0: Cascading FASM Base-243 Protector & Zero-Float ACP Checkouts"
date: 2026-11-30
description: "Commit efc7b80 on contact.8b.is (v0.5.0) pairs a 97-line x86_64 FASM Base-243 ternary request cascade (zero CAPTCHA, zero float ops) with a 9-tool zero-float Streamable-HTTP MCP server and stateful Agentic Commerce Protocol (ACP 2026-04-17) checkout sessions."
tags: [rust, fasm, ternary, zero-float, mcp, acp, security, 8b-is]
section: research
draft: false
---

# Contact.8b.is v0.5.0: cascading FASM Base-243 protector & zero-float ACP checkouts

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

At `00:28 EST` on `2026-11-30`, the `contact.8b.is` workspace tagged **`v0.5.0`** (`efc7b80`), extending its `#![no_std]` / `#![forbid(unsafe_code)]` / `#![deny(clippy::float_arithmetic)]` reverse-auction and 70-zone `.is` exchange kernel with a bare-metal Flat Assembler (`fasm`) request filter and Agentic Commerce Protocol (`ACP`) checkout endpoints.

---

## 1. Cascading `FASM64P` Base-243 ternary protector (`asm/contact_protector_x86_64.fasm`)

Instead of serving third-party CAPTCHAs or Turnstile challenges, `contact.8b.is` v0.5.0 routes requests through a 97-line x86_64 FASM capsule (`FASM64P`, magic `0x62`) backed by a compile-time `243`-entry lookup table (`fasm_base243_lut`, unpacking each byte in `[0..242]` into `5` balanced trits `{-1, 0, +1}`, clamping out-of-range bytes `>= 243` to neutral center `121`):

- **Stage `T0` (`fasm_t0_redirect_guard64`, `13 B` = `65` trits):** Instant early-exit check for `Host` header spoofing, `X-Forwarded-Host` injection, and open-redirect prefixes (`//`, `\`, `@`, `http:`). Clean `GET` traffic exits at `T0`.
- **Stage `T1` (`fasm_t1_impersonate_dot160`, `32 B` = `160` trits):** Screens cross-site mutation forgery and unsealed `@8b.is` steward impersonation.
- **Stage `T2` (`fasm_t2_hug_of_death_dot320`, `64 B` = `320` trits):** Separates legitimate read surge traffic (`+SURGE_SHIELD`) from L7 `POST` floods (`-SHED`).
- **Constraints:** `FP_OPS = 0`, zero heap allocations, zero syscalls inside the assembly cascade.

---

## 2. Stateful ACP (`2026-04-17`) & 9-tool zero-float MCP server

Commits `9b03177` (`v0.4.0`) and `efc7b80` (`v0.5.0`) expose both a Streamable-HTTP JSON-RPC 2.0 MCP endpoint (`POST /mcp` and `--mcp-stdio`) and stateful ACP REST endpoints:

- **9 zero-float MCP tools:** `contact_get_status`, `contact_list_bids`, `contact_quote_bid_salience` (backed by the `g8t.is` minted capsule `contact_bid_salience_score_i64`, `5.42 cyc/op`), `contact_place_bid`, `contact_search_domains_and_store`, `contact_submit_domain_or_store_offer`, `contact_acp_create_checkout`, `contact_acp_complete_checkout`, and `contact_inspect_protector`.
- **ACP `checkout_sessions` (`API-Version: 2026-04-17`):** Integer minor-unit pricing (`unit * 100`, `FP_OPS = 0`) across `70` authoritative DNS zones (`48` two-character `.is` roots) and `4` sovereign storefront items (`76` feed SKUs), with deterministic `15%` discount accounting when settling in Foken (`fkn`).

---

## 3. Verification receipt

Verified directly in the local `contact-8b-is` workspace (`cargo test`):

- **`contact-core` (`4 passed; 0 failed`):** `domain_quotes_protect_sanctuary_and_discount_fkn`, `rejects_extractive_pii_bids`, `seal_carries_0x62_msb`, `fasm_ternary_cascade_defends_redirect_impersonation_and_hug_of_death`.
- **`contact-server` (`3 passed; 0 failed`):** `mcp_initialize_and_9_tools_roundtrip`, `acp_checkout_lifecycle_create_update_complete`, `fasm_protector_blocks_steward_impersonation_and_open_redirect`.
- **Release profile (`Cargo.toml`):** `opt-level = 3`, `lto = true`, `codegen-units = 1`, `strip = true`, `panic = "abort"`.

Measured facts. Understandable explanations. Owner authority.

- Sovereign desk: **[contact.8b.is](https://contact.8b.is)** · Capsule registry: **[g8t.is](https://g8t.is)**
- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)** · **[github.com/8b-is/ayeos](https://github.com/8b-is/ayeos)**
- Core lab & feeds: **[8b.is](https://8b.is)** · **[pocoo.vaked.dev](https://pocoo.vaked.dev)**
