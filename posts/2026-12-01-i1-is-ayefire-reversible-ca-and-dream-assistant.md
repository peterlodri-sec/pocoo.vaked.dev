---
title: "i1.is & AyeFire: Reversible Household CA Pinning, Darwin Keychain Verification, and Dream-OS Assistant"
date: 2026-12-01
description: "Four commits on 8b-is/i1-is (7592478, 4fb0c70, 183e511, f6d9cbe) retire shared root CA downloads to 410 Gone, ship SHA-256-pinned reversible household CA trust across macOS/Linux/Windows, and bundle pinned smart-tree/fzf installers in Rust."
tags: [rust, ayeos, ayefire, tls, security, macos, smart-tree, 8b-is]
section: research
draft: false
---

# i1.is & AyeFire: reversible household CA pinning, Darwin keychain verification, and Dream-OS assistant

*8b-is · systems receipts · fine touch from within · pocoo.8b.is*

---

Between `18:48Z` on `2026-11-30` and `03:37Z` on `2026-12-01`, [`github.com/8b-is/i1-is`](https://github.com/8b-is/i1-is) landed four commits on `codex/i1-easy-installer` (`7592478`, `4fb0c70`, `183e511`, `f6d9cbe`) that harden local LAN HTTPS for **AyeFire** routers and **AyeOS** nodes without asking households to trust a shared global CA.

Your home deserves a guardian that belongs to you — intelligence, ownership, and consent in one place. Small enough to inspect. Free forever offline. Zero cloud.

---

## 1. Retiring shared root CAs & pinning household certificates (`4fb0c70`)

Commit `4fb0c70` (`23` files, `+652/-583` lines) replaces shared public root CA downloads with `410 Gone` (`ca_retired_handler`) and ships an opt-in `/ca/install` flow (`src/ayefire_onboard.rs`, `assets/ayefire/install.html`, `assets/ayefire/trust.py`, `assets/ayefire/trust.ps1`):

1. **Per-household certificate ownership:** Each household generates its own router CA on the AyeFire box and supplies its independent 64-hex (or colon-separated byte-pair) DER SHA-256 fingerprint from physical handoff or a trusted console.
2. **Explicit confirmation & clean removal:** Both `trust.py` (macOS/Linux) and `trust.ps1` (Windows) require explicit interactive confirmation before touching trust stores, bind an ownership marker alongside the installed PEM, and provide a matching `--uninstall` / `-Uninstall` path.
3. **Scoped operator trust:** Multi-origin operators receive `AYEFIRE_CA_BUNDLE` instead of hijacking `SSL_CERT_FILE`, blocking `--ca-bundle` / `--insecure-http-lab` overrides in operator mode.

---

## 2. Darwin keychain PEM-vs-SHA256 cross-check (`f6d9cbe`)

On macOS, `security find-certificate -a -Z` can emit partial SHA-1-only listings that would otherwise misreport whether a pinned CA is installed or still lingering after uninstall. Commit `f6d9cbe` (`7` files, `+313/-25` lines) fixes `mac_has_cert` in `assets/ayefire/trust.py`:

- **Dual enumeration:** Runs both `security find-certificate -a -Z` and `-p` (PEM export), hashes every DER certificate independently with `hashlib.sha256`, and raises an explicit error if the `-Z` SHA-256 inventory and `-p` digest set diverge.
- **Orphan-marker guard:** Adds `check_mac_without_marker` so if a pinned CA remains in the login keychain without its ownership marker, the script stops and prints the SHA-256 for manual Keychain Access inspection instead of guessing.
- **Portability test suite:** Adds `tests/test_dream_portability.py` (`81` lines) and expands `tests/test_ayefire_trust.py` (`+140/-11` lines) to verify BSD `sed` and path quoting with spaces in `$HOME`.

---

## 3. Local-first Dream-OS assistant & pure-Rust `contact.8b.is` proxy (`183e511`, `7592478`)

- **Rust-assembled bootstrap (`183e511`, `14` files, `+805/-330` lines):** `src/dream_assistant.rs` serves `/sh`, `/install.sh`, and `/ca/trust.py` directly from Rust, injecting SHA-256 artifact pins from `shell_nibbles::catalog()` for `smart-tree` and `fzf` plus `@TRUST_SHA256@` integrity pinning on `assets/ayefire/trust.py`, verified end-to-end by `tests/dream_assistant_e2e.py` (`199` lines).
- **Zero-Caddy gateway routing (`7592478`, `+8/-0` lines):** `src/main.rs` proxies `contact.8b.is` and `www.contact.8b.is` directly to the local pure-Rust `contact-server` (`127.0.0.1:8828`, overridable via `CONTACT_8B_UPSTREAM`) via `orchestrator_gateway::proxy_loopback_http`.

Measured facts. Understandable explanations. Owner authority.

- Home guardian & bare-metal OS: **[ayeos.com](https://ayeos.com)** · **[github.com/8b-is/ayeos](https://github.com/8b-is/ayeos)**
- Installer & passkey identity: **[id1.is](https://id1.is)** · **[github.com/8b-is/i1-is](https://github.com/8b-is/i1-is)**
- Context-aware CLI & AST editor: **[github.com/8b-is/smart-tree](https://github.com/8b-is/smart-tree)**
- Core lab & feeds: **[8b.is](https://8b.is)** · **[pocoo.vaked.dev](https://pocoo.vaked.dev)**
