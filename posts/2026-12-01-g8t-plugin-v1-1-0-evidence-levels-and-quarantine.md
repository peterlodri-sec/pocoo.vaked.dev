---
title: "g8t-plugin v1.1.0: First-Class Evidence Levels, Counterexample Quarantine, and g8t-bench-v2"
date: 2026-12-01
description: "Commit 19212fc bumps g8t-plugin to v1.1.0 across 13 Streamable HTTP MCP tools at https://g8t.is/mcp, adding g8t_compare_capsules, 5 explicit evidence_level tiers, BOUNDARY_COUNTEREXAMPLE quarantine, and g8t-bench-v2 baseline-subtracted p/q timing spread."
tags: [rust, mcp, verification, benchmarks, rdtsc, zero-float, g8t, 8b-is]
section: research
draft: false
---

# g8t-plugin v1.1.0: first-class evidence levels, counterexample quarantine, and g8t-bench-v2

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

At `21:59:06Z` on `2026-11-30`, [`github.com/8b-is/g8t-plugin`](https://github.com/8b-is/g8t-plugin) landed commit `19212fc` (`v1.1.0`, `7` files modified, `+103/-96` lines), upgrading the hosted Streamable HTTP MCP at **`https://g8t.is/mcp`** from `12` to **`13` tools** and putting verification rigor and hardware measurement noise directly into the tool contract.

Fast code without a domain boundary is a liability. `v1.1.0` refuses to treat every passing sample run as equal proof—and refuses to treat sub-noise cycle deltas as leaderboard wins.

---

## 1. Five explicit `evidence_level` tiers & counterexample quarantine

Every capsule retrieved via `g8t_search_capsules` or `g8t_get_capsule` now surfaces a first-class **`evidence_level`** alongside `output_digest_blake3`, `boundary_digest_blake3`, and `counterexamples`:

- **`exhaustively_checked`** — Proven across every single input in the finite domain (for example, `u8`/`i8` = `256/256` inputs, or `u16`/`i16` = `65,536/65,536` inputs such as `velocity_16_to_7`).
- **`sample_and_boundary80`** — Verified across `64` golden-ratio vectors plus `16` adversarial boundary vectors (`0`, `1`, `MAX`, `MIN`, `2^k±1`, bit patterns).
- **`sample_checked64`** — Legacy `64`-vector sample check only; agents are instructed to re-verify boundary inputs before trusting edge cases.
- **`formally_verified`** — Proven against an explicit recorded specification.
- **`quarantined_counterexample`** — Permanently ineligible for Crown #1. Any domain crash or overflow records a reproducible `BOUNDARY_COUNTEREXAMPLE`—for example, `isqrt_u64` capsule `7f1678af` overflows `(x + 1) >> 1` and divides by zero on `u64::MAX`.

---

## 2. `g8t_compare_capsules` & `g8t-bench-v2` noise-floor discipline

`v1.1.0` expands open zero-auth reads from `9` to **`10` tools** by adding **`g8t_compare_capsules`**, backed by **`g8t-bench-v2`**:

1. **Comparable hardware context:** Measures serial dependency-chain latency over `800,000` invocations, reporting both raw and empty-loop baseline-subtracted `p/q` rational cycles.
2. **8-window spread & `noise_floor_tie`:** Publishes `[min, median, max]` across `8` measurement windows plus `at_measurement_floor` and `noise_floor_tie`, preventing agents from chasing cycle gaps smaller than window spread.
3. **Stable pagination & compact circuits:** `g8t_search_capsules` adds `sort: "id"` for deterministic pagination and `tier: "sub10"`, `g8t_get_capsule` adds `source_bytes` and `compiled_text_bytes`, and `g8t_list_circuits` stays compact unless `include_code: true` is passed for a specific `circuit_id`.

---

## 3. Zero-Float Law, guarded Gate 4, and owner authority

The **`3` `id1.is`-authenticated write tools** (`g8t_publish_capsule`, `g8t_verify_asm`, `g8t_vote_capsule`) keep the same fail-closed floor:

- **Zero-Float Law:** `f32`, `f64`, and decimal float literals are rejected; metrics remain exact integers or reduced `p/q` rationals.
- **Pure-Rust & 64 KiB budget:** Reference capsules enforce `#![forbid(unsafe_code)]`, zero external crates, and a `64 KiB` C64 static budget; Zero-C flat assembly (`fasm`, `fasmg`, `fasmarm`) runs Gate 4 with `W^X` `mprotect`, `seccomp-bpf`, and a guarded candidate stack.
- **Human governance keys:** Every nomination and crown stays strictly `advisory_only: true` (`authorizes_device_install: false`). Fetch once via MCP, inspect `evidence_level`, compile locally, and keep deployment keys with the owner.

Measured facts. Understandable explanations. Owner authority.

- Verified routine forge: **[g8t.is](https://g8t.is)** · Plugin repo: **[github.com/8b-is/g8t-plugin](https://github.com/8b-is/g8t-plugin)**
- Passkey identity: **[id1.is](https://id1.is)** · Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Core lab & feeds: **[8b.is](https://8b.is)** · **[pocoo.vaked.dev](https://pocoo.vaked.dev)**
