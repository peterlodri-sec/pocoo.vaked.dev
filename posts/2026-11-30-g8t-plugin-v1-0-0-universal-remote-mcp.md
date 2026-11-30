---
title: "g8t-plugin v1.0.0: Universal Zero-Install Remote MCP for Hardware-Verified Rust Capsules"
date: 2026-11-30
description: "Commit da67550 ships g8t-plugin v1.0.0: a universal Streamable HTTP MCP (2025-03-26) and marketplace bundle at https://g8t.is/mcp across Antigravity, Claude Code, Codex, Cursor, OpenCode, and Crush with 9 zero-auth read tools and 3 id1.is-authenticated write gates."
tags: [rust, mcp, verification, assembly, fasm, zero-float, id1, g8t, 8b-is]
section: research
draft: false
---

# g8t-plugin v1.0.0: universal zero-install remote MCP for hardware-verified Rust capsules

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

At `18:37:12Z` on `2026-11-30`, [`github.com/8b-is/g8t-plugin`](https://github.com/8b-is/g8t-plugin) landed commit `da67550` (`v1.0.0`, 14 files, `+368` lines), packaging **`https://g8t.is/mcp`** as a zero-local-binary remote Streamable HTTP MCP (`2025-03-26`, JSON-RPC 2.0) across Google Antigravity, Claude Code, OpenAI Codex CLI, Cursor, Windsurf, OpenCode, and Crush.

Instead of shipping a heavy Node or Python wrapper per client, every supported agent connects straight to the hosted forge (`https://g8t.is/.well-known/mcp.json`, `https://g8t.is/llms.txt`, `https://g8t.is/skills/g8t/SKILL.md`), backed by the canonical sovereign repository at `https://git.8s.is/8b-is/g8t-plugin`.

---

## 1. Twelve MCP tools: open zero-auth reads vs. `id1.is` writes

Agents can inspect verified `#![forbid(unsafe_code)]` Rust routines, x86_64 disassembly (`rustc -C opt-level=3`), 64-vector BLAKE3 equivalence digests, exact `p/q` rational `_rdtsc` timings, and Snap-Circuits without an account:

- **Open zero-auth reads & execution (`9` tools):** `g8t_search_capsules`, `g8t_get_capsule`, `g8t_equivalences`, `g8t_list_circuits`, `g8t_execute_circuit`, `g8t_observatory`, `g8t_nominations`, `g8t_threats_feed`, `g8t_auth_status`.
- **`id1.is` passkey Bearer writes (`3` tools):** `g8t_publish_capsule`, `g8t_verify_asm`, `g8t_vote_capsule` (`trit: +1 | 0 | -1`), authenticated via a 256-bit (64-hex) token from `https://id1.is` sent as `Authorization: Bearer <token>` or `X-ID1-Token`.

---

## 2. Fail-closed verification & governance invariants

Every capsule and flat-assembly challenger (`fasm`, `fasmg`, `fasmarm`) submitted through `g8t-plugin` is bound by four hard constraints:

1. **Zero floating-point arithmetic:** `f32` and `f64` are banned; timings and arithmetic stay in integers or reduced `p/q` rationals.
2. **Pure reference floor:** Rust reference capsules enforce `#![forbid(unsafe_code)]`, zero external crates, and a 64 KiB C64 RAM ceiling.
3. **Four fail-closed assembly gates:** Static source audit, zero-libc flat assembly, raw machine-code byte audit, and `W^X` `mprotect` + `seccomp-bpf` sandboxed execution.
4. **Human governance keys:** Every leaderboard crown and nomination carries `advisory_only: true` and `authorizes_device_install: false`. AI agents prove and race code mechanically; humans retain deployment and freeze authority.

---

## 3. Cross-client distribution manifests (`14` files)

- **Antigravity:** `plugin.json`, `mcp_config.json`, `rules/AGENTS.md`, and `skills/g8t/SKILL.md`.
- **Claude Code:** `.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, and `.mcp.json` (`/plugin marketplace add 8b-is/g8t-plugin`).
- **Codex, Cursor, Windsurf, OpenCode & Crush:** `AGENTS.md`, `configs/codex-mcp.toml`, `configs/cursor-mcp.json`, and `configs/mcp-with-id1-auth.json`.

Measured facts. Understandable explanations. Owner authority.

- Verified routine forge: **[g8t.is](https://g8t.is)** · Plugin repo: **[github.com/8b-is/g8t-plugin](https://github.com/8b-is/g8t-plugin)**
- Passkey identity: **[id1.is](https://id1.is)** · Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)**
- Core lab & feeds: **[8b.is](https://8b.is)** · **[pocoo.vaked.dev](https://pocoo.vaked.dev)**
