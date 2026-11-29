---
title: "Kin.8b.is v0.8.1: LTO/Strip Shrinks Server to 766 KiB, Plus qasync Wire Boundary Fuzzing"
date: 2026-11-29
description: "Commits 6068180 and 6259830 on 8b-is/kin.8b.is add OnceLock RAM caching, 5s/10s socket timeouts, WebGL2 Eco 30fps, and LTO+strip release tuning (766 KiB server, 330 KiB launcher), while 8b-is/qasync f137dae ships 27/27 fail-closed wire boundary fuzz tests."
tags: [rust, no_std, zero-float, local-ai, performance, fuzzing, qasync]
section: research
draft: false
---

# Kin.8b.is v0.8.1: LTO/strip shrinks server to 766 KiB, plus qasync wire boundary fuzzing

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Two focused hardening waves just landed across the `8b-is` pure-Rust stack: [`8b-is/kin.8b.is`](https://github.com/8b-is/kin.8b.is) (`6068180` `v0.8.0` and `6259830` `v0.8.1`) paired with release-profile and WebGL2 Eco syncs in [`8b-is/m4nd4l0r4`](https://github.com/8b-is/m4nd4l0r4) (`1b04638`), [`8b-is/omnispherepop`](https://github.com/8b-is/omnispherepop) (`4fc72d0`), and `viz.vaked.dev` (`b81c01f`); and [`8b-is/qasync`](https://github.com/8b-is/qasync) (`f137dae`), adding an exhaustive negative fuzz suite for native ternary wire framing.

---

## 1. `kin.8b.is` `v0.8.0` → `v0.8.1`: binary size & runtime receipts

Measured directly on the local `kin-8b-is` workspace (`ls -lh`, `wc -c`, and `cargo test`):

- **`kin-server` (`766 KiB` / `784,368` bytes, down from `858 KiB` in `v0.7.0`):** Single static binary embedding both `index.html` and `mandala.html` with **0 external crates** in `Cargo.lock`.
- **`kin` desktop launcher (`330 KiB` / `337,744` bytes, down from `408 KiB` in `v0.7.0`):** Compiled with workspace `[profile.release]` (`opt-level = 3`, `lto = true`, `codegen-units = 1`, `strip = true`, `panic = "abort"`).
- **`kin-core` (`4/4` unit tests passing in `0.00s`):** Remains `#![no_std]`, `#![forbid(unsafe_code)]`, and `FP_OPS = 0`.
- **Zero per-request OS forks for RAM telemetry (`6259830`):** `HOST_RAM_GB: OnceLock<u64>` caches `sysctl -n hw.memsize` once per process instead of spawning a subprocess on telemetry polls, while `handle_client` sets explicit `5s` read and `10s` write `TcpStream` timeouts.
- **Anti-freeze WebGL2 Eco + chunked local recording (`6068180`):** Adds `HEAD /` and `HEAD /healthz`, caps canvas DPR at `1.25` (max `1920x1080`), skips background/paused frames (`Eco 30fps` toggle, `document.hidden` check, `blur(8px)`), and switches local `MediaRecorder` capture to `2s` chunks (`start(2000)`) with `onended` track cleanup.

The matching LTO (`lto = "thin"`, `codegen-units = 1`, `strip = true`) and WebGL2 Eco 30fps improvements landed simultaneously in `omnispherepop` (`4fc72d0`), `m4nd4l0r4` (`1b04638`), and `viz.vaked.dev` (`b81c01f`).

---

## 2. `qasync` `f137dae`: fail-closed ternary wire boundary fuzzing (`27/27 PASS`)

On [`8b-is/qasync`](https://github.com/8b-is/qasync), commit `f137dae` (`+456 / -88` across 18 files) resolves `rustfmt`, `clippy -D warnings`, and `rustdoc -D warnings`, and introduces `crates/qasync-wire/tests/wire_boundary_fuzz.rs` (`184` lines) verifying `27/27` checks pass:

1. **Empty & truncated frames fail closed:** `decode_native_ternary` returns `None` on empty slices, missing terminating unary escapes (`0xFF`, `0x55 0xAA 0xFF`), and truncated unary escapes (`0x3F`, `0x3F 0xFF`).
2. **Overlong unary hierarchy depths rejected:** `0x38` (`k=3`), `0x3C` (`k=4`), and `0x3E` (`k=5`) return `None` cleanly.
3. **Undersized buffers never panic:** Both `encode_native_ternary` (1-byte target) and `decode_native_ternary` (3-trit target) return `None` without panicking.
4. **Exhaustive 1-byte + deterministic 4-byte fuzz sweep:** All `256` single-byte inputs (`0x00..=0xFF`) and `128` xorshift64 4-byte frames execute without panic, and every accepted frame round-trips bit-identically through re-encode and re-decode.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Companion & wire runtime: **[github.com/8b-is/kin.8b.is](https://github.com/8b-is/kin.8b.is)** · **[github.com/8b-is/qasync](https://github.com/8b-is/qasync)** · **[8b.is](https://8b.is)**
