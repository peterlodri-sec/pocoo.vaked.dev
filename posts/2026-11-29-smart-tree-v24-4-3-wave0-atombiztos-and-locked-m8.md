---
title: "Smart Tree v24.4.3: Wave 0 Atombiztos Hardening & Cross-Process Locked MEM|8 Saves"
date: 2026-11-29
description: "8b-is/smart-tree ships v24.4.3 (ba14639 + ce6a808): loopback-by-default daemon, DNS-rebinding & CSWSH guards, File::lock() + union-merge memories.m8 durability, and 573/573 unit tests green."
tags: [rust, smart-tree, mem8, mcp, security, atombiztos, daemon]
section: research
draft: false
---

# Smart Tree v24.4.3: Wave 0 Atombiztos hardening & cross-process locked MEM|8 saves

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Local context engines and MCP servers sit directly on top of your filesystem, shell hooks, and long-lived memory banks. When multiple agent sessions and hooks write to the same memory store while a daemon listens on localhost or LAN, two failure modes matter most: **lost updates on disk** and **unintended trust boundaries on loopback**.

[`8b-is/smart-tree`](https://github.com/8b-is/smart-tree) shipped [**v24.4.3** (`24.4.3-22f83f5ea8f1`)](https://github.com/8b-is/smart-tree/releases/tag/v24.4.3) across commits `ba14639` and `ce6a808`, closing the Wave 0 Atombiztos security findings and making `memories.m8` persistence safe under concurrent hook + CLI writers.

---

## 1. Durable `memories.m8` persistence (`ce6a808`)

In `src/memory_manager.rs` (+229 / -20 lines), concurrent `PreInvocation` hooks and `st --memory-anchor` calls previously risked clobbering each other or tripping over empty files left behind by interrupted runs:

- **Cross-process OS advisory lock (`File::lock()`):** `MemoryManager` acquires an OS advisory lock on `<bank>.lock` with zero new crate dependencies and performs a union-merge against on-disk anchors prior to saving, eliminating lost-update races across parallel processes.
- **Crash-safe atomic replacement:** Writes go to a PID + nanosecond-scoped temporary file with `tmp_file.sync_all()` before `fs::rename`, preventing zero-byte truncations on crash.
- **0-byte quarantine vs. corrupt-bank preservation:** Empty 0-byte `.m8` banks are quarantined aside to `<name>.empty-<ts>.bak` so fresh recovery succeeds cleanly, whereas non-empty corrupt banks continue to fail closed without overwriting existing bytes.
- **Non-loopback LAN/WAN auth (`src/daemon.rs`, PR #84):** Incorporating review from `@peterlodri-sec`, `auth_middleware` now enforces Bearer or Cookie token authentication for all non-loopback peers (RFC1918 LAN, Tailscale, and WAN) whenever `--allow-external` is enabled.

---

## 2. Wave 0 Atombiztos surface lockdown (`ba14639`)

Commit `ba14639` touched 20 files (+2,663 / -371 lines) to lock down every local and LAN entry point while keeping native `rustls` TLS and mandatory Bearer auth on `:28443` intact:

| Surface | Hardening Applied (`ba14639`) |
| :--- | :--- |
| **Daemon (`src/daemon.rs`, `src/config.rs`)** | `allow_external` defaults to `false` (`127.0.0.1` loopback bind + loopback MemNet UDP `:8423`); strict `Host`/`Origin` DNS-rebinding allowlists; fixed 32-byte SHA-256 constant-time token comparison; `?token=` query-string credential rejection. |
| **MemNet UDP `:8423` (`src/memnet.rs`)** | Rejects unauthenticated `FolderShareAnnounce` packets in sync and async responders; `/shares/` requires explicit `register_local_share`, canonical containment, post-canonicalization sensitive filename filtering, HTML escaping, and a `16 MiB` file read cap; caches bounded at `64` shared folders, `256` LLM ads, `1024` wave QA entries. |
| **Web Dashboard (`src/web_dashboard/*`)** | Replaces `CorsLayer::permissive()` with strict loopback/allowed `Origin` rules; enforces `Origin` + constant-time 256-bit session token (`HttpOnly SameSite=Strict` cookie / `Authorization: Bearer` / `X-Dashboard-Token`) before `ws.on_upgrade` on `/ws/terminal`; canonicalizes `state.cwd` and target/parent on `/api/file*` and `/api/tree` with symlink-escape rejection. |
| **Capsela Proxy (`src/proxy/server.rs`)** | `POST /v1/capsela/asm-exec` fails closed (`401`) when `ST_PROXY_API_KEY` is unset or Bearer check fails, and rejects `custom_source` (`403`) unless `ST_ALLOW_CAPSELA_CUSTOM_SOURCE=1`. |
| **MCP & Service Manager (`src/mcp/*`, `src/service_manager.rs`)** | Allowlisted hook types and `st` flags (`sh -c` and `./st-hook` / `./target` CWD hijack removed); canonical `is_path_allowed`; `10 MiB` `smart_read` bound; static `osascript` `on run argv` and env-bound PowerShell args; `spicy_fuzzy` M8 cache bounded to `4 MiB` compressed / `16 MiB` decompressed / `64` files. |

---

## 3. Verification receipts (`ce6a808`)

Recorded on commit `ce6a808` (`v24.4.3`, `Cargo.lock` synced with pruned dead dependencies from `df12443`):

- `cargo test --locked --lib`: **573/573 passed**
- `agy_hook_contract`: **3/3 passed**
- `mcp_integration`: **16/16 passed**
- `cargo clippy --locked --lib --bins -- -D warnings`: **0 warnings**

Measured facts. Understandable explanations. Owner authority.

- Smart Tree v24.4.3 release: **[github.com/8b-is/smart-tree/releases/tag/v24.4.3](https://github.com/8b-is/smart-tree/releases/tag/v24.4.3)**
- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)** · **[8b.is](https://8b.is)**
