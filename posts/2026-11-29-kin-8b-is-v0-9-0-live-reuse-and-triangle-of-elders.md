---
title: "Kin.8b.is v0.9.0: Live Instance Reuse & PiP Drag, Plus Triangle of Elders Dev-Time Council"
date: 2026-11-29
description: "Commit e2613ff on 8b-is/kin.8b.is ships v0.9.0 with CLI route flags, live kin-server reuse, pointer-captured PiP drag, and MIME-guarded WebM recording (766 KiB server, 346 KiB launcher, 0 external crates), while 8b-is/omnispherepop 00f4757 adds the dev-time Triangle of Elders council."
tags: [rust, no_std, zero-float, local-ai, cli, privacy, omnispherepop]
section: research
draft: false
---

# Kin.8b.is v0.9.0: live instance reuse & PiP drag, plus Triangle of Elders dev-time council

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Two focused engineering commits landed back-to-back at `16:03 EST` across the `8b-is` pure-Rust local stack: [`8b-is/kin.8b.is`](https://github.com/8b-is/kin.8b.is) `v0.9.0` (`e2613ff`, `g8t.is` capsule `19b93114`) and [`8b-is/omnispherepop`](https://github.com/8b-is/omnispherepop) (`00f4757`).

---

## 1. `kin.8b.is` `v0.9.0` (`e2613ff`): CLI routing & live launcher reuse

Measured directly on the local `kin-8b-is` workspace (`ls -la` on release binaries and `cargo test`):

- **`kin-server` (`784,368` bytes / `766 KiB`) & `kin` desktop launcher (`354,384` bytes / `346 KiB`):** Zero external crates in `Cargo.lock`, `#![forbid(unsafe_code)]` across `kin-core`, `kin-desktop`, and `kin-server`, with `4/4` `kin-core` unit tests passing in `0.00s` (`FP_OPS = 0`).
- **Live instance reuse (`crates/kin-desktop/src/main.rs`):** Before spawning `kin-server`, `kin` probes `TcpStream::connect(&bind)`. When a local server is already listening on `127.0.0.1:8818` (or `--port PORT` / `KIN_BIND`), it opens the requested target route directly instead of failing with `AddrInUse` and prints the active `45` unified Hugging Face models count (`0 B` cloud egress).
- **Direct surface flags:** `kin` now accepts `--studio` (`/#studio`), `--mandala` (`/mandala`), `--port PORT`, `--no-open`, `--version` / `-V`, and `-h` / `--help`.
- **Guarded WebM codec & draggable FaceTime PiP (`crates/kin-server/src/index.html`):** Screen recording selects `video/webm;codecs=vp9,opus` when `MediaRecorder.isTypeSupported(...)` confirms support, falling back cleanly to `video/webm` or the browser default. The FaceTime PiP shell gains `enablePipDrag()` with `setPointerCapture`, `8px` viewport clamping, and button-click passthrough.

---

## 2. `omnispherepop` (`00f4757`): Triangle of Elders dev-time council

On [`8b-is/omnispherepop`](https://github.com/8b-is/omnispherepop), commit `00f4757` (`+163` lines across `skills/triangle-of-elders/SKILL.md` and `scripts/elders_council.sh`) formalizes a **strictly dev-time-only** parallel engineering council:

1. **Parallel Elder queries:** `elders_council.sh` queries **DeepSeek-V4.1-Flash** (AMD Developer Token Lab) for fast SWE implementation/edge-case notes and **Nemotron** (`nvidia/nemotron-3.5-lightning-30b-a3b`, NVIDIA NIM) for `#![no_std]` / zero-float / concurrency critique in parallel.
2. **Zero-leak header injection:** Authorization headers are passed via `curl --config -` over stdin so API tokens never appear on `argv`, in logs, or in end-user companion binaries (`kin-server`, `kin-core`, `ospop`, `phx` remain 100% offline with `cloud_egress_bytes: 0`).
3. **Hard 8b.is invariants:** `FP_OPS = 0` in core crates, zero-purple UI tokens (`#0b1116`, `#4ecdc4`, `#2ecc71`, `#f39c12`), and zero XML in runtime wire formats.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Local companion & weight programming: **[github.com/8b-is/kin.8b.is](https://github.com/8b-is/kin.8b.is)** · **[github.com/8b-is/omnispherepop](https://github.com/8b-is/omnispherepop)** · **[8b.is](https://8b.is)**
