# Token Plan Usage for DSH

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

**Know how much of your AI plans is left without leaving DSH.**

A 30px ring lives in a 42px round button at the right of the sidebar account row. Pin 1–3 metrics, hover for a multi-line summary, click to open the usage popup grouped by plan with remaining percentages, wallet balances and relative reset countdowns. **Stay on one plan or mix plans freely, drag to reorder, and preview every settings change live on the real sidebar** — no more console hopping.

| Service | What you can see |
|---|---|
| **OpenCode Go** | **Remaining** 5-hour, weekly and monthly quota with relative reset countdowns; hover for the exact reset time |
| **DeepSeek** | The signed-in account's **wallet balance**; when unavailable it falls back to the API-key balance endpoint (not token usage quota) |
| **Xiaomi MiMo** | Token Plan usage and account balance (console Cookie required) |

## Highlights

- **1–3 pinned metrics**: one metric = a single ring with a centred OpenCode square mark or the official DeepSeek whale; two = complementary upper/lower arcs on one circle; three = outer/middle/inner concentric rings. Tracks `#ffffff30`, progress arcs `#eee`; the round trigger gets a hover fill and a blue keyboard focus ring.
- **Fixed plan / custom metrics**: fixed mode draws only from the selected plan's metrics; custom mode mixes plans, and picking a metric already held by another slot swaps the two positions.
- **Drag to reorder**: drag the 6-dot grip up or down with live row displacement, or focus the grip and use ↑/↓.
- **Popup plans + full-ring reference**: tick which plans appear in the popup (at least one; order is group order). Balance-capable plans (DeepSeek, Xiaomi MiMo) get a "full-ring reference" (¥100 by default) that turns the balance into a proportional arc and balance alert.
- **Low-balance alert (two thresholds)**: an explicit switch plus a period threshold (10% by default), a balance threshold (5% by default, measured against the full-ring reference) and a colour (`#ff9385` by default; pick a custom colour or restore the default). Values change colour only when strictly below their threshold.
- **Relative countdown + exact time**: the popup's third column shows `<1m`, `12m`, `1h 30m`, `1d 7h`, `2d`; at 3 days or more it shows a date. Hovering or focusing a row shows the exact bubble `Resets Dec 20 15:19` (`12月20日 15:19 重置` in Chinese).
- **Usage settings entry**: the popup footer shows `Updated HH:MM` + `Usage settings ›`, which closes the popup and opens this bundle's detail page.
- **Live preview**: every unsaved edit (mode, metrics, order, popup plans, full-ring references, alerts) drives the real sidebar ring, tooltip and popup immediately; leaving without saving reverts to the saved config. `Reset` restores the V4 defaults (save afterwards); `Save settings` persists and refreshes the sidebar.

**Works out of the box**: only plans whose provider is registered in DSH models are shown. Configure it under **Settings → Plugins → Token Plan Usage** (bundle `dsh-token-plan-usage`); no config files to hand-write. Settings are stored in `~/.dsh/dsh-token-plan-usage.json` (`version: 4`; v1–v3 files migrate on read and are rewritten on the next save).

**Install**: run `plugin_manager install_bundle target=/absolute/path/to/dsh-token-plan-usage` in DSH (replace the path with this repository's local directory).

**Compatibility**: requires DSH `0.3.0-rc.2` or a later `0.3.x` (Node `^24.22.3 || >=26.13.1`); current version `1.3.0`.

**Data & safety**: percentages and ring arc lengths mean **remaining**, not used; the balance ratio = balance / full-ring reference. Credentials are stored and used by the DSH host; except while you paste a Cookie, stored credentials are never returned to the browser. The plugin sends no model chat requests.

[Install, configuration and troubleshooting](docs/GUIDE.md) · [Data semantics and limits](docs/quotas.md) · [中文](README.md) · [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)

Credentials: `OPENCODE_GO_API_KEY`, `DEEPSEEK_API_KEY` (optional when signed in), `XIAOMI_TOKEN_PLAN_COOKIE` (Xiaomi usage).

## License

Original code and documentation in this repository are licensed under the **MIT + NO CLAUDE License (MITNC-1.0)** (SPDX: `LicenseRef-MITNC-1.0`; see [LICENSE](LICENSE)). It grants MIT-style rights — use, copy, modify, merge, publish, distribute, sublicense and sell — to everyone **except** Anthropic, PBC, its affiliates, personnel acting for it, and automated systems owned or operated by it (the "Excluded Party"); all rights are reserved against those parties, including an express text-and-data-mining opt-out (LICENSE Section 2). This is a source-available license, not an OSI-approved open-source license.

Portions adapted from third-party MIT-licensed projects remain under the MIT License; notices and the full MIT text are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The DeepSeek whale mark geometry comes from DeepSeek Harness's `FishLogo` (MIT, Copyright (c) 2026 DeepSeek).
