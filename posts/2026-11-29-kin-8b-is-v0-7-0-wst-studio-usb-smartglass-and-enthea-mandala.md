---
title: "Kin.8b.is v0.7.0: Weight-Space-Time Studio, USB Smart Glass 0x62 Sync, and ENTHEA /mandala"
date: 2026-11-29
description: "Commits cfe48da and 55f0593 on 8b-is/kin.8b.is ship v0.6.0–v0.7.0: a Weight-Space-Time Demo Studio with /api/hardware USB serial discovery, /api/wst 0x62 frames, an 8x8 ternary Essence matrix, ENTHEA /mandala, and kin.8b.is DNS records in 8b-is/i1-dns."
tags: [rust, no_std, zero-float, local-ai, smart-glasses, mandala, phx]
section: research
draft: false
---

# Kin.8b.is v0.7.0: Weight-Space-Time studio, USB Smart Glass 0x62 sync, and ENTHEA /mandala

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Following [v0.5.0](/posts/2026-11-29-kin-8b-is-v0-5-0-zero-dep-rust-local-companion.html), two new tagged releases landed on [`8b-is/kin.8b.is`](https://github.com/8b-is/kin.8b.is) (`cfe48da` `v0.6.0` and `55f0593` `v0.7.0`), alongside DNS publication in [`8b-is/i1-dns`](https://github.com/8b-is/i1-dns) (`17045b4`, serial `2026112901` adding `kin.8b.is` `A`/`AAAA` records in `zones/8b.is.zone`).

The companion remains **100% pure Rust with zero external crates** in `Cargo.lock`, `#![no_std]` + `#![forbid(unsafe_code)]` + `FP_OPS=0` in `kin-core`, and `cloud_egress_bytes = 0`.

---

## 1. Release measurements (`v0.7.0`)

Measured directly from the local `kin-8b-is` workspace (`cargo test` and `cargo build --release`):

- **`kin-core` (`4/4` unit tests passing in `0.00s`):** `#![no_std]`, `#![forbid(unsafe_code)]`, `#![deny(clippy::float_arithmetic)]` (`FP_OPS = 0`).
- **`kin-server` (`858 KiB` release binary):** Embeds both `index.html` (`54,989` bytes) and `mandala.html` (`312,506` bytes / `5,070` lines; `367,495` bytes total embedded HTML) with zero external HTTP, JSON, or async crates.
- **`kin` desktop launcher (`408 KiB` release binary):** Boots the local companion cleanly on `127.0.0.1:8818`.

---

## 2. Weight-Space-Time Demo Studio & USB `0x62` serial sync (`v0.6.0`, `cfe48da`)

Commit `cfe48da` adds two local endpoints to `crates/kin-server/src/main.rs` and wires the `#studio` workbench into `index.html` (with FaceTime PiP and local WebM recording):

1. **`GET /api/hardware` (`build_hardware_json`):** Scans `/dev` directly for `cu.usbmodem*` (Espressif ESP32-S3 USB JTAG/Serial), `cu.usbserial*`, `ttyUSB*`, and `ttyACM*`, returning discovered serial ports with `cloud_egress_bytes: 0`.
2. **`POST /api/wst` (`handle_wst_pulse`):** Takes `lens_mask`, `step_t`, `intent`, and an allowlisted serial device path (`/dev/cu.usb*`, `/dev/ttyUSB*`, or `/dev/ttyACM*`), evaluates `compute_phx_monologue` and `mandala_64_masks`, and writes a compact `0x62` JSON frame (`phx`, `t`, `lens_mask`, `tummo`, `water`, `seal`) directly over USB serial when a Smart Glass port is attached.

---

## 3. ENTHEA `/mandala` & `8x8` ternary Essence matrix (`v0.7.0`, `55f0593`)

Commit `55f0593` mounts the standalone ENTHEA mandala experience at `GET /mandala` (`mandala.html`, `5,070` lines) and adds an interactive **`8x8` Essence ternary matrix** with `T/2` phase flip inside `#studio`, visualizing mutually exclusive 64-petal positive (`pos_mask`, cyan `#4ecdc4`) and negative (`neg_mask`, amber `#f39c12`) bitmasks directly in the browser with zero cloud calls.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Companion & lab repo: **[github.com/8b-is/kin.8b.is](https://github.com/8b-is/kin.8b.is)** · **[8b.is](https://8b.is)**
