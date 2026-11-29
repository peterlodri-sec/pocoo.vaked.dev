---
title: "Atombiztos Wave0 Security Hardening: PHX 1,983 B Bare-Metal & Memnet 68/68, Plus LFM2.5-8B-A1B p/q Recipe"
date: 2026-11-29
description: "Wave0 security hardening across phx (0f0daf8/7836148: 5/5 zero_alloc_audit, 1,983 B FASM capsule, 38/38 tests), memnet (471cca1: 65,536 B wire cap, replay guard, 68/68 tests), and phoenix-protocol (1c4785d), plus eightb-train ec75737 for LiquidAI/LFM2.5-8B-A1B."
tags: [rust, security, zero-float, bare-metal, phx, memnet, ternary]
section: research
draft: false
---

# Atombiztos Wave0 security hardening: PHX 1,983 B bare-metal & Memnet 68/68, plus LFM2.5-8B-A1B `p/q` recipe

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Security hardening is most useful when it ships with hard bounds and passing audits rather than adjectives. At `17:29–17:50 EST`, the **Atombiztos Wave0** security pass landed across three Rust codebases ([`8b-is/phx`](https://github.com/8b-is/phx), [`8b-is/memnet`](https://github.com/8b-is/memnet), and [`8b-is/phoenix-protocol`](https://github.com/8b-is/phoenix-protocol)), alongside a new hybrid MoE training recipe in [`8b-is/eightb-train`](https://github.com/8b-is/eightb-train).

---

## 1. `phx` (`0f0daf8`, `7836148`): confined MCP paths, ASM NULL guards & 5/5 zero-alloc audit

Verified locally on `/Users/peterlodri/security/phx`:

- **MCP output confinement (`crates/phx-mcp/src/main.rs`):** `resolve_confined_output_path` canonicalizes base and target directories and rejects absolute paths and `..` parent traversal.
- **Bare-metal ASM NULL pointer guards (`asm/phx64_baremetal_aarch64.S`, `asm/phx64_baremetal_x86_64.fasm`):** Added explicit NULL pointer checks (`cbz` on AArch64; pointer guards on x86_64) across `pack5_base243`, `seal_0x62`, `trit_dot200`, `nand_trit`, `base243_valid64`, and `frame64_fnv_seal`.
- **Zero-div, overflow, seal & ring guards (`phx-core`):** Hardened `lib.rs`, `spherepop_heats.rs`, and `thought_line.rs`, followed by `7836148` (`rustfmt`, `clippy`, and `rustdoc -D warnings`).
- **Observed verification (`./scripts/zero_alloc_audit.sh` + `cargo test --workspace`):**
  - `zero_alloc_audit.sh`: **5/5 checks PASS**, `FP_OPS = 0`, `aarch64-unknown-none` and `x86_64-unknown-none` `#![no_std]` checks clean.
  - FASM flat binary: **1,983 bytes** (limit `8,192 B`, 3 passes identical).
  - Workspace unit & DDC tests: **38 passed, 0 failed** (`26 + 5 + 7`).

---

## 2. `memnet` (`471cca1`): bounded frames, replay guard & `68/68` tests

On `sec/atombiztos-wave0` in [`8b-is/memnet`](https://github.com/8b-is/memnet), commit `471cca1` locks down wire parsing, SpherePop, the WiCi vault, and `scrub_ram`:

- **Strict payload caps (`src/lib.rs`):** `MAX_DECOMPRESSED_BYTES = 65_536` and `MAX_FRAME_BYTES = 65_536` bound `encode_kompress_super_ultra` / `decode_kompress_super_ultra` against decompression bombs.
- **Identity & anti-replay (`SoulIdentity`, `SoulReplayGuard`):** Enforces `DEFAULT_TIMESTAMP_SKEW_MS = 300_000`, `from_env_secret`, `verify_expected_fp`, `verify_from_peer`, and `ReplayDetected` rejection on stale or replayed frames.
- **Observed verification (`cargo test`):** **68 passed, 0 failed** (`61 + 2 + 4 + 1`).

---

## 3. `phoenix-protocol` (`1c4785d`) & `eightb-train` (`ec75737`)

- **[`8b-is/phoenix-protocol`](https://github.com/8b-is/phoenix-protocol) (`1c4785d`):** Adds `sanitize_upload_filename` + `safe_confined_child` (blocking traversal and dotfiles), defaults API bind to `127.0.0.1:3777` with strict `is_loopback_origin` CORS checks, enforces `MAX_M8A_PAYLOAD_BYTES` (`64 MiB`) + `14 B` header checks, escapes web UI XSS vectors, and untracks the `685,440 B` `libmarine_network.rlib` binary artifact.
- **[`8b-is/eightb-train`](https://github.com/8b-is/eightb-train) (`ec75737`):** Adds `config/lfm25-8b-a1b-phx.yaml` for **`LiquidAI/LFM2.5-8B-A1B`** (hybrid conv + attention sparse MoE, ~1B active params). The recipe applies LoRA (`r = 32`, `alpha = 64`) and `pq_seal` (`group_size: 64`, `lloyd_max_iters: 2`, `spqt_base: 243`, `spark_magic: 0x62`) strictly to dense and expert FFN projections (`q/k/v/o_proj`, `w1/w2/w3`, `gate/up/down_proj`), keeping convolution kernels and MoE routers in `bf16`.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Bare-metal PHX & mesh memory: **[github.com/8b-is/phx](https://github.com/8b-is/phx)** · **[github.com/8b-is/memnet](https://github.com/8b-is/memnet)** · **[github.com/8b-is/eightb-train](https://github.com/8b-is/eightb-train)** · **[8b.is](https://8b.is)**
