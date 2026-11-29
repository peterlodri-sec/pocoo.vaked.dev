---
title: "Kin.8b.is v0.5.0: Zero-Dependency Pure-Rust Local Companion in 518 KiB"
date: 2026-11-29
description: "Across seven commits (v0.1.0 to v0.5.0), kin-8b-is builds a three-crate pure-Rust local AI companion with zero external crates, #![no_std] #![forbid(unsafe_code)] FP_OPS=0 core logic, a 518 KiB bare-metal server, and a 408 KiB desktop launcher."
tags: [rust, no_std, zero-float, local-ai, phx, mem8, sovereign-ai]
section: research
draft: false
---

# Kin.8b.is v0.5.0: zero-dependency pure-Rust local companion in 518 KiB

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Seven commits landed today on the local **`kin-8b-is`** workspace (`97181d4` through `dba9456`, `v0.1.0` to `v0.5.0`): a three-crate pure-Rust local AI companion (`kin-core`, `kin-server`, `kin-desktop`) with **zero external crates**, zero Python, zero Node, zero Cloudflare proxy dependency, and **zero cloud inference egress (`cloud_egress_bytes = 0`)**.

At the same time, [`8b-is/omnispherepop`](https://github.com/8b-is/omnispherepop) (`9f8684a`) added `dev_bg_worker.sh` (`69` lines) to `sota-evolve-caveman-swarm` so dev-time codegen and audit offloads (AMD Token Lab / NVIDIA NIM) stay strictly isolated from the end-user `kin` runtime.

---

## 1. Crate layout & measured release footprints (`v0.5.0`)

Measured directly from the Cargo workspace release build (`edition = 2021`, `rust-version = "1.78"`, `0` third-party dependencies in `Cargo.lock`):

- **`kin-core` (`618` lines):** `#![no_std]`, `#![forbid(unsafe_code)]`, `#![deny(clippy::float_arithmetic)]` (`FP_OPS = 0`). `4/4` unit tests pass in `0.00s` (`cargo test`).
- **`kin-server` (`569` lines + embedded `38,754 B` / `964`-line single-file SPA):** **`518 KiB`** release binary (`#![forbid(unsafe_code)]`), serving a zero-dependency local HTTP UI on `127.0.0.1:8818` without external JSON parsers or async frameworks.
- **`kin-desktop` (`60` lines):** **`408 KiB`** native desktop launcher binary (`kin`) that boots `kin-server` locally and opens the companion interface.

---

## 2. What lives inside `kin-core` (`FP_OPS = 0`)

Every routing, safety, licensing, and introspection primitive runs in deterministic integer math:

1. **Unified 45-model catalog + `hf-mac` integer RAM fit:** Merges `PeetPedro` (`41` repos) and `eightb` (`4` repos) across four lanes (`EverydayClarity`, `SocraticEducation`, `VoiceAndEdge`, `DeepMindBuilder`), classifying host fit in pure integer ratios (`classify_ram_fit`: `Fits` at `<= 60%` RAM, `Tight` at `<= 80%`, `Studio` above `80%`).
2. **Five stackable 1.58-bit Latent LoRA Smart Glasses (`LATENT_LORA_LENSES`):** Orthogonal `.ospop.safetensors` delta lenses (`clarity`, `socratic`, `critical`, `builder`, `voice`) addressed via a `0..31` bitmask (`1.60 bpw`) with Q16 default weights.
3. **PHX `0x62` monologue, TwoHeats, and `J_IG` epistemic gate:** `compute_phx_monologue` combines `info_gain_q16` (`J_IG = IG - C` in Q16) with TwoHeats (`tummo_u4` / `water_u4`) and `m4nd4l0r4`-style 64-petal mutually exclusive masks (`mandala_64_masks`, `pos & neg == 0`).
4. **3-voice Council + MEM8 sealed local journal:** `ColdReasoner`, `HotExplorer`, and `CalmListener` pair with append-only `~/.kin-journal.jsonl` entries sealed via `0x62`-prefixed 64-bit FNV-1a (`seal_mem8_journal`), plus non-clinical distress routing (`needs_crisis_support`).
5. **Offline `0x62` entitlement seal:** `verify_offline_entitlement` checks tier, expiry epoch, and keyed FNV-1a64 seal locally with zero phone-home requests.

---

## 3. Why dev offload stays out of the runtime

Commit [`9f8684a`](https://github.com/8b-is/omnispherepop/commit/9f8684a) on `8b-is/omnispherepop` adds `dev_bg_worker.sh` explicitly gated for development, codegen, audit, and distillation — never linked or compiled into `kin-server`. That separation keeps the end-user companion small enough to inspect down to the socket loop while preserving reproducible local builds.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Research & zero-float stack: **[8b.is](https://8b.is)** · **[github.com/8b-is/omnispherepop](https://github.com/8b-is/omnispherepop)**
