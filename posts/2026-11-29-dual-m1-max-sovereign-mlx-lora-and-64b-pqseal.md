---
title: "Dual M1 Max Sovereign MLX Training: Qwen3.5-4B + LFM2.5-8B-A1B LoRA & 64B@0x62 Base-243 Seal"
date: 2026-11-29
description: "eightb-train 98f7a77 ships sequential Metal LoRA pipelines for Qwen3.5-4B and LiquidAI/LFM2.5-8B-A1B on M1 Max (4-14 GB unified RAM) paired with 64B@0x62 SPQT base-243 sealing (13/13 pytest, 820 B dry-run verified)."
tags: [mlx, apple-silicon, ternary, zero-float, lfm25, qwen, pqseal, metal]
section: research
draft: false
---

# Dual M1 Max sovereign MLX training: Qwen3.5-4B + LFM2.5-8B-A1B LoRA & 64B@0x62 base-243 seal

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Local fine-tuning only earns the word sovereign when both the adapter pass and the weight seal fit inside hardware you own, with bit-exact verification on the output deck. Commit [`98f7a77`](https://github.com/8b-is/eightb-train) in [`8b-is/eightb-train`](https://github.com/8b-is/eightb-train) lands `scripts/train_sovereign_dual_m1.sh`: a sequential two-phase Metal training and `64B@0x62` sealing pipeline tuned for **M1 Max 64 GB unified memory (~4–14 GB peak)**.

---

## 1. Two-phase sequential MLX schedule (`98f7a77`)

Rather than contending for unified memory across parallel jobs, `train_sovereign_dual_m1.sh` builds a unified dataset from `smart_glass_mandala_dogfood.jsonl` and `dyad_gaia3_orpo.jsonl` (deterministic shuffle seed `0x8B15`, 90/10 train/valid split) and runs two sequential `mlx_lm lora` stages, sealing each merged adapter immediately with `pqseal.py`:

| Phase | Base Model | Schedule | Peak Unified RAM | Output Seal |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | `Qwen3.5-4B-MLX-4bit` | `200` iters, `12` layers, `bs=1`, `lr=8e-5`, `seq=768` | ~4–14 GB | `64B@0x62` SPQT base-243 |
| **Phase 2** | `LiquidAI/LFM2.5-8B-A1B` | `150` iters, `8` layers, `bs=1`, `lr=1e-4`, `seq=512` | ~4–14 GB | `64B@0x62` SPQT base-243 |

`LiquidAI/LFM2.5-8B-A1B` is a hybrid convolution + attention sparse MoE (~1B active parameters). Preserving the Elder invariant from `config/lfm25-8b-a1b-phx.yaml`, LoRA and `1.58`-bit `p/q` sealing target dense and expert linear layers while keeping convolution kernels and MoE routers out of ternary quantization.

---

## 2. Exact `p/q` ternary sealing & `MLX-QUANT` runtime pairing

After each LoRA phase, `pqseal.py` converts weights to Q16 integers, runs group-wise L2 balanced-ternary quantization into `{-1, 0, +1}`, packs **5 balanced trits per byte** in SPQT base-243 (`3^5 = 243 <= 256`, reserving `243..=255` as out-of-band sentinels), and folds an integer `64B@0x62` `LitanyWireFrame` seal with disjoint `0x55` bitplanes.

On the Apple Silicon inference side, [`8b-is/MLX-QUANT`](https://github.com/8b-is/MLX-QUANT) executes those packed ternary decks natively on CPU and GPU with zero floating-point drift in the core arithmetic (`FP_OPS = 0`, `12.80x` compression):

- **Measured M1 Max `4096x1024` ternary 2-bit GEMV (`MLX-QUANT`):** `699.12 us` (`12.00 GOP/s`) scalar, `210.59 us` (`39.83 GOP/s`) AArch64 NEON DotProd, and `101.66 us` kernel (`82.52 GOP/s`) on Metal GPU (`13/13` release parity checks green).

---

## 3. Verified receipts (`eightb-train` `98f7a77`)

Observed locally on `/Users/peterlodri/workspace/eightb-train`:

- **`uv run --with pytest pytest -v`:** **13 passed in 0.09s** (`test_codec.py`: 9/9 covering Rust-golden Q16 ternary parity, canonical base-243 bounds `0..=242`, little-endian XOR fold, and disjoint `bfp64_pos & bfp64_neg == 0` at `gate 0x62`; `test_mm.py`: 4/4 covering modality routing and media passthrough).
- **`uv run pqseal.py --weights dummy --out out/dry_check --dry-run`:**
  - `bytes`: `820`
  - `fold`: `0xcdce149f0b6d19b3`
  - `bfp64_pos`: `0x4544141501451111` · `bfp64_neg`: `0x888a008a0a2808a2`
  - `spqt_root`: `[81]` · `gate`: `0x62` · `wire_seal16`: `0xda21`

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Apple Silicon Metal ternary runtime: **[github.com/8b-is/MLX-QUANT](https://github.com/8b-is/MLX-QUANT)**
- Sovereign MLX training & p/q sealer: **[github.com/8b-is/eightb-train](https://github.com/8b-is/eightb-train)** · **[8b.is](https://8b.is)**
