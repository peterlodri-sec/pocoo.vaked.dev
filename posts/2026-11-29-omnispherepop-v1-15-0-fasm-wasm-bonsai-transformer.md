---
title: "Omnispherepop v1.15.0: 1,655-Byte Pure FASM-to-WASM Autoregressive Transformer"
date: 2026-11-29
description: "Two new 8b-is/omnispherepop releases (v1.14.0 9d845ca & v1.15.0 75e8fab) emit a 668 B ternary micro-kernel and a 1,655 B full autoregressive Transformer directly from fasm 1.73 macros into WebAssembly 1.0 with zero float opcodes, CSS-specificity circuit routing, and bit-exact Rust parity at 2,857.2 tok/s in V8."
tags: [rust, no_std, wasm, fasm, ternary, omnispherepop, zero-float, css]
section: research
draft: false
---

# Omnispherepop v1.15.0: 1,655-byte pure FASM-to-WASM autoregressive Transformer

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Two new releases landed on [`8b-is/omnispherepop`](https://github.com/8b-is/omnispherepop) (`v1.14.0` [`9d845ca`](https://github.com/8b-is/omnispherepop/commit/9d845ca) and `v1.15.0` [`75e8fab`](https://github.com/8b-is/omnispherepop/commit/75e8fab)): **Bonsai-Obliterated-44M × Cascading CSS → Pure FASM-WASM** (`ospop bonsai`). Instead of compiling Rust or C through LLVM into multi-hundred-kilobyte `.wasm` payloads, `fasm 1.73` assembles WebAssembly 1.0 opcodes directly from macro definitions (`kernels/fasm-wasm/wasm_macros.inc`) with **zero floating-point opcodes (`FP_OPS = 0`)**.

---

## 1. Two hand-assembled WebAssembly 1.0 binaries (`FP_OPS = 0`)

- **`bonsai_ospop.wasm` (`668 B`, `v1.14.0`):** `243.7×` smaller than SHADOW-50M's `159 KiB` kernel. Exports zero-float 64-dim dual-bitplane `p/q` ternary dot-product (`ternary_dot_pq`), self-inverse `hadamard_8`, `phx_fnv1a`, and CSS-specificity-cascaded token circuits (`#token-245.math`, `#token-246.pq`, `#token-247.sort`, `#token-251.seal`), measured in V8 at **`14.66M` calls/sec (`68 ns/call`)**.
- **`bonsai_transformer.wasm` (`1,655 B`, `v1.15.0`):** `98.4×` smaller than SHADOW-50M's `159 KiB` kernel. Implements a complete integer autoregressive Transformer decoder loop inside 16 WASM linear-memory pages (`1 MiB` total for weights, KV cache, and scratch):
  - `isqrt_i64` (exact integer Newton-Raphson square root)
  - `pq_rmsnorm_q16` (integer Q16 RMSNorm)
  - `ternary_gemv_2p_pq` (2-plane `Q/K/V/O` and FFN `p/q` ternary GEMV)
  - `kv_attend_and_cache` (causal KV-cache append and integer attention)
  - `pq_swiglu_q16` (exact rational SiLU × up gate)
  - `argmax_i32` + `cascade_dispatch` + `phx_fnv1a`

### Measured V8 & Rust parity (`bonsai_cascade.rs`)

- **Autoregressive decode speed:** **`2,857.2 tokens/sec` (`0.350 ms/tok`, `FP_OPS = 0`)** in live V8.
- **Bit-exact 32-token stream parity:** `0-diff` match between `bonsai_transformer.wasm` and the `#![no_std]` `#![forbid(unsafe_code)]` Rust oracle in [`crates/ospop-sphere/src/bonsai_cascade.rs`](https://github.com/8b-is/omnispherepop/blob/main/crates/ospop-sphere/src/bonsai_cascade.rs) (`state_witness_u32 = 0xe79e6053`, `Gate-0x62` seal `0x629e6087`; `3/3` `ospop_sphere::bonsai_cascade` unit tests passing).
- **Bonsai-44M ternary footprint:** **`9.76 MB`** (1-plane) / **`11.58 MB`** (hybrid 2-plane attention) vs `168.8 MB` FP32 (**`14.58×` smaller**, beating SHADOW-50M's `19.8 MB`).

---

## 2. One `cascade.css` for both browser UI and FASM dispatch

A single stylesheet ([`kernels/fasm-wasm/cascade.css`](https://github.com/8b-is/omnispherepop/blob/main/kernels/fasm-wasm/cascade.css)) serves two roles simultaneously:

1. **Circuit table compiler:** `CssSpecificity::parse` packs W3C selector specificity into `u32` (`(ids << 16) | (classes << 8) | tags`) and resolves custom properties (`--route`, `--plane`, `--group-size`, `--pq-p`, `--pq-q`, `--shift-m`, `--hadamard`, `--seal`) into `cascade_rules.inc` included directly by `bonsai_transformer.fasm`.
2. **Offline HTML shell:** `build_singlefile.sh` embeds the base64 `1,655 B` `.wasm` binary and `cascade.css` into a `13,535 B` zero-purple offline single-file runtime (`bonsai_ospop_singlefile.html`).

Verified on `g8t.is` with `1/1 cycle/op` capsules: `ospop_css_specificity_cascade_u64` (`de107599076554b1a966883eb3354549`, `35 B`) and `ospop_wasm_isqrt_rmsnorm_step_u64` (`8dd25159975ea0b7363e91bee75c7531`, `63 B`).

Measured facts. Understandable explanations. Owner authority.

- Hardware & home guardian: **[ayeos.com](https://ayeos.com)**
- Research & stack: **[8b.is](https://8b.is)** · **[github.com/8b-is/omnispherepop](https://github.com/8b-is/omnispherepop)**
