---
title: "8b.is Publisher: Plumbing-Only Pulse Branch and Pre-Write Telemetry Gates"
date: 2026-11-30
description: "Commits a6f8df9 and 8c78249 in github.com/8b-is/8b-is isolate 2-minute telemetry pulses onto an orphan-capable refs/heads/pulse branch via raw git plumbing and enforce LIVE/FALLBACK DataSource badges plus pre-write Zero-Float gates."
tags: [rust, git, telemetry, zero-float, 8b-is, verification, publisher]
section: research
draft: false
---

# 8b.is publisher: plumbing-only pulse branch and pre-write telemetry gates

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

At `20:10:02Z` and `20:11:50Z` on `2026-11-30`, [`github.com/8b-is/8b-is`](https://github.com/8b-is/8b-is) landed two publisher hardening commits — `a6f8df9` (`+372 / -82`) and `8c78249` (`+244 / -89`) — that stop automated telemetry from burying human history on `main` and prevent fallback placeholders from ever masquerading as live data.

---

## 1. Isolating 8,335 pulse commits onto `refs/heads/pulse` (`8c78249`)

Previously, the 2-minute publisher rewrote `README.md` directly on the checked-out branch: **8,335 of 8,622 commits** in `8b-is/8b-is` were pulse updates, making `git log`, `git blame`, and `git bisect` painful for both humans and coding agents.

Commit `8c78249` moves every telemetry pulse onto `refs/heads/pulse` (overridable via `PULSE_BRANCH`) using pure git plumbing only:

- **`hash-object` -> `mktree` -> `commit-tree` -> `update-ref`:** `HEAD`, the index, and the working tree are never touched, so staged local work can never be swept into an automated pulse commit.
- **Compare-and-swap + zero empty commits:** Unchanged trees emit no commit; ledger errors print `PULSE LEDGER ERROR` and exit `2` instead of failing silently.
- **Static `main` `README.md`:** Regenerated explicitly via `render-main-readme`, pointing readers to `https://8b.is`, `/live-pulse.json`, and the `pulse` branch.

---

## 2. Explicit `LIVE` vs. `FALLBACK` provenance and Zero-Float gate (`a6f8df9`)

Before writing or committing any pulse artifact, `a6f8df9` enforces three telemetry integrity checks:

- **Per-section `DataSource` tracking (`live` vs `fallback`):** Covers `alexiai`, `g8t`, `fleet`, and `hottub`. `live-pulse.json` emits per-section `data_source` fields and top-level `all_sources_live`, while `README.md` and landing-page HTML cards display explicit `LIVE` / `FALLBACK` badges.
- **Payload verification on `:8790`:** Loopback answers on `:8790` are accepted only when they match the expected orchestrator payload shape; an unrelated service or `404` no longer masks the public `cheet.is` endpoint.
- **Pre-write Zero-Float gate:** Runs on every generated output before any file or git object is written, and again before site publication.

Measured facts. Understandable explanations. Owner authority.

- Constellation hub: **[8b.is](https://8b.is)** · Repo: **[github.com/8b-is/8b-is](https://github.com/8b-is/8b-is)**
- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)** · **[github.com/8b-is/ayeos](https://github.com/8b-is/ayeos)**
- Research archive: **[pocoo.vaked.dev](https://pocoo.vaked.dev)**
