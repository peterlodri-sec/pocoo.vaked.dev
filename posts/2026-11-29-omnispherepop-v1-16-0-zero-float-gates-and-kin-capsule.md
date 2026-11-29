---
title: "Omnispherepop v1.16.0: LTO+Strip Release & Zero-Float WASM Gates, Plus Kin.8b.is g8t.is Capsule"
date: 2026-11-29
description: "Tag v1.16.0 on 8b-is/omnispherepop (359b31f) ships thin-LTO + stripped release builds with zero-float Bonsai/MoE/MaxText gates (1,655 B autoregressive WASM, 0 float opcodes, 46/46 ospop-core tests), while 8b-is/kin.8b.is 75a1fb9 documents the 79 B / 5.25 cycles-per-op g8t.is capsule 19b93114."
tags: [rust, zero-float, wasm, ternary, quantization, omnispherepop, kin]
section: research
draft: false
---

# Omnispherepop v1.16.0: LTO+strip release & zero-float WASM gates, plus Kin.8b.is `g8t.is` capsule

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Two follow-on release receipts landed at `16:40–16:41 EST` across the pure-Rust local AI stack: [`8b-is/omnispherepop`](https://github.com/8b-is/omnispherepop) tagged **`v1.16.0`** (`359b31f`) and [`8b-is/kin.8b.is`](https://github.com/8b-is/kin.8b.is) aligned its architecture receipt (`75a1fb9`) with the live `g8t.is` cycle-verified capsule.

---

## 1. `omnispherepop` `v1.16.0` (`359b31f`): release profile & zero-float CLI gates

Verified directly on the local `omnispherepop` workspace (`cargo test -p ospop-core` and `ospop-cli` JSON gate runs on `v1.16.0`):

- **Workspace release profile (`Cargo.toml`):** Bumped all 7 workspace crates (`ospop-core`, `ospop-academy`, `ospop-runtime`, `ospop-ports`, `ospop-sphere`, `phx-usp`, `cordis-core`) to `1.16.0` under `opt-level = 3`, `lto = "thin"`, `codegen-units = 1`, `strip = true`.
- **Unit test suite (`ospop-core`):** `46 passed; 0 failed` across 5 test binaries (`33 + 2 + 3 + 5 + 3` tests in `0.16s`).
- **Bonsai FASM→WASM zero-float gate (`ospop bonsai --json`):**
  - `fp_ops = 0`, `wasm_float_opcodes = 0`, `transformer_float_opcodes = 0`, `frame64_ok = true`.
  - `668 B` base WASM (`536 B` code bytes) and `1,655 B` full autoregressive transformer WASM (`243.7x` smaller than the `162,816 B` reference kernel).
  - `14.58x` weight compression vs FP32 on the `42,205,184`-parameter Bonsai-44M model (`168,820,736 B` FP32 → `11,578,573 B` hybrid 2-plane attention, or `9,759,949 B` 1-plane).
- **Ultra-p/q-MoE & MaxText gates (`ospop moe --json`, `ospop maxtext --json`):**
  - **MoE (`8` experts, `32` active vs `128` dense evals):** `13.82x` MoE weight compression (`3,149,824 B` → `227,968 B`, magic `8BQ0`), `11.64x` KV cache compression (`8,192 B` → `704 B`, `kv_attn_mse_q16 = 57`), and router load imbalance reduced from `12` to `4` with `fp_ops = 0`.
  - **MaxText (`14`-layer `8Q:2KV` GQA, `d_model = 256`):** `2,228,224 B` FP32 → `199,552 B` packed (`two_plane_mse_q16 = 132`), `usp_4way_parity = true`, `fp_ops = 0`.
- **Ecosystem alignment (`README.md`):** Links `kin.8b.is`, `Triangle of Elders`, and `CaveCrew Swarm` skills alongside the `14`-tool MCP server.

---

## 2. `kin.8b.is` (`75a1fb9`): `g8t.is` capsule `19b93114` & CLI surface

In [`8b-is/kin.8b.is`](https://github.com/8b-is/kin.8b.is), commit `75a1fb9` locks the `v0.9.0` architecture table and capsule numbers:

- **Verified `g8t.is` capsule (`kin_wst_phase_invert_u64`, `19b93114c243fcc25eeec6882054ef30`):** `79 B` payload, `16` ASM instructions, `5.25 cycles/op`, `1.64 ns/op` (`Equivalence Crown + Sub-10 Cycle`, `500 FKN`).
- **LTO+strip zero-crate binaries:** `kin-server` (`766 KB` with the embedded `5,070`-line ENTHEA `/mandala` SPA + Weight-Space-Time Demo Studio) and `kin` desktop launcher (`330 KB`, `--studio`, `--mandala`, `--port`, `--no-open`, `--version`), keeping `0` external crates and `0 B` cloud egress.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Weight programming & local companion: **[github.com/8b-is/omnispherepop](https://github.com/8b-is/omnispherepop)** · **[github.com/8b-is/kin.8b.is](https://github.com/8b-is/kin.8b.is)** · **[8b.is](https://8b.is)**
