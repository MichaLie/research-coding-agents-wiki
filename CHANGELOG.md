# Changelog

All notable public changes to this resource are documented here.

## Unreleased

- Preserve data class and search when using shortcuts. Explain excluded names, distinguish keyword matches and add stable record links.
- Distinguish the application, the location of inference and the institutional boundary. Show dated evidence, plan details, controls, remaining risks and two historical citation warnings inside the reader.
- Add a stacked phone layout, keyboard access, browser regression checks and offline build tests. Catalogue records, verification dates and release metadata are unchanged.

- Added plain-text AI reading guide (`llms.txt`, synced to `docs/llms.txt` by `build.py` and linked from `README.md`, `docs/index.html`, and `docs/sitemap.xml`), a querying section in `README.md`, and read-only query signposts in `AGENTS.md`, `CLAUDE.md`, and `MAINTENANCE.md`. No catalog records, ratings, or verification dates changed.
- Cleaned stale preview wording in `resource_metadata.json` (`evidence_statement`) and the rendered page banner (`Release 2.5.1 (evidence reviewed 2026-12-04).`), and guarded `evidence_statement` against preview wording in `validate_catalog.py --release`. No catalog records, ratings, verification dates, or `metadata.jsonld` changed.

## 2.5.1 — 2026-12-18

- Replaced 15 source links that vendors had moved: Coder Agents (2), Crush (4), JetBrains Junie (1), Kimi Code CLI (3), MiniMax Code (2) and Open WebUI (3). The weekly link check reported them as 404. Each new address was opened on 18 December 2026 and carries the statement the old one was cited for. No label, rating or note changed, and verification dates are unchanged.
- Two reported links still return 404 and stay cited for now, because no current vendor page carries the statement they were cited for: the models page of the retired Junie IDE plugin (JetBrains Junie) and the K-AI setup page (KNIME K-AI). Both records need a wording decision at the next review.

## 2.5.0 — 2026-12-04

- Re-verified all 78 tools against current first-party sources. A separate agent tried to refute every safety-relevant change, and a cross-tool pass checked consistency. 79 of the 80 records carry the new verification date.
- Removed Sourcegraph Cody: Sourcegraph announced on 9 November 2026 that it reaches end of life on 31 January 2027.
- Added 3 tools: LibreChat, MiniMax Code and SAS Viya Copilot. LibreChat and MiniMax Code document special-category routes on institution-controlled infrastructure; SAS Viya Copilot does not.
- Labels: Warp and Kimi Code CLI read opt-out; the Grok Build terminal tool reads open-core. Cursor is now the Grok Build desktop app.
- Aider, the Tabby server and Poolside carry a stalled-maintenance warning.
- Recorded method, verdicts and limits in `evidence/LIVE_AUDIT_2026-12-04.md` and `evidence/reverify-2026-12-04/`.
- Set the immutable release reference after owner review and publication authorization.

## 2.4.0 — 2026-11-06

- Re-verified all 71 tools against current first-party sources. A separate agent tried to refute every safety-relevant change, and a cross-tool pass checked consistency. All 78 records carry the new verification date.
- Removed Jules: Google is winding it down (read-only from 11 November 2026, shutdown on 31 December) and points users to Antigravity.
- Added 8 tools: Open WebUI, Data Formulator, Amazon SageMaker Data Agent, Codewhale, MATLAB Copilot, KNIME K-AI, Claude for Excel and Freebuff. Open WebUI, Data Formulator and Codewhale document special-category routes on institution-controlled infrastructure.
- Data-handling labels: Claude Code reads no-train (zero data retention needs Anthropic's per-organisation approval), Julius AI reads opt-out, Kimi Code CLI reads trains.
- Corrected over-promising wording for several tools (Datalore, Amp, Devin EU, Posit Assistant, Codex) and kept Zerve's data handling as unknown after a proposed change was refuted.
- Recorded method, verdicts and limits in `evidence/LIVE_AUDIT_2026-11-06.md` and `evidence/reverify-2026-11-06/`.
- Set the immutable release reference after owner review and publication authorization.

## 2.3.0 — 2026-10-10

- Re-verified all 61 retained tools against current first-party sources. A separate agent tried to refute every safety-relevant change, and a cross-tool pass made privacy judgments consistent. 70 of 71 records carry the new verification date.
- Added 11 tools: Poolside Agent CLI, Snowflake Cortex Code, Notebook Intelligence, MLJAR Studio, JASP, IBM Bob, Coder Agents, Kimi Code CLI, Deep Agents Code, Oh My Pi and DeepSeek Harness. Moved DataFoundry to an evidence hold; Nobie stays held.
- Documented special-category routes for six tools, each restricted to a fully local or institution-controlled configuration with explicit controls: Copilot CLI offline mode, Codex CLI with local models, the Antigravity SDK, Posit Assistant with local models, self-hosted Roomote and Zerve Self-Managed.
- Removed vendor-hosted tiers from qualifying routes (Factory Private, GitLab Dedicated for Government). Required Ollama's local-only mode wherever a route names Ollama, and required disabling default web, update and telemetry egress.
- Applied one data-handling rule to tiered products: Windsurf, Devin, Hex and Jules now read opt-out; Antigravity reads no-train.
- Fixed the Free/academic filter, which listed tools whose academic note said no programme existed.
- Recorded method, verdicts and limits in `evidence/LIVE_AUDIT_2026-10-10.md` and `evidence/reverify-2026-10-10/`.
- Set the immutable release reference after owner review and publication authorization.

## 2.2.0 — 2026-09-11

- Reviewed all 60 baseline entries against current first-party evidence. Updated
  59 retained public summaries and added Pi and Zencoder, producing 61 displayed
  tools. Nobie is held outside the catalog with its prior record and reconsideration
  conditions preserved; this does not mark the company or product discontinued.
- Corrected Kiro operational storage, Replit Enterprise-only agreement scope,
  Amp retention terminology, Ante binary licensing and exported log contents,
  and multiple plan, pricing and model-route changes. DataFoundry remains one
  product after checking its parent/distribution relationship.
- Added an explicit `unknown` data-handling value for unresolved training/retention
  evidence. Zerve uses this value; Clusy's own-service no-training statement is
  distinguished from non-uniform provider controls. Suitability policy is unchanged.
- Clarified configuration-dependent Local/ZDR/No-train legends. Preserved stable
  identifiers, recorded source access and dated decisions, and set the immutable
  release reference after owner review and publication authorization.

## 2.1.1 — 2026-08-14

- Added a visible version-and-date badge to the index header, generated from
  `resource_metadata.json`, so the most recent published update is legible at
  a glance and refreshes automatically with every release.
- No tool records, suitability classifications, or data distributions changed.

## 2.1.0 — 2026-08-13

- Re-verified all 43 retained records against current first-party vendor/project sources through six delegated review slices; 28 records were materially updated (pricing, model backends, data-handling terms, contractual gates, moved or dead vendor URLs) and every record carries a 2026-08-13 evidence-check date.
- Added 17 records from five discovery lanes after per-candidate first-party verification, including Grok Build, Muse Code, Qwen Code, Factory (Droids), GitLab Duo Agent Platform, Roomote, Microsoft 365 Copilot Analyst, LM Studio Bionic, and local/self-hosted data tools; two candidates were rejected (shai: maintenance health; Rowboat: out of scope).
- Completed the first-party-confirmed Windsurf to Devin Desktop rename and retired Hex's discontinued "Magic" branding, keeping former names as aliases on stable IDs.
- Tightened conservative classifications where vendor evidence weakened or vanished, including Amp's retention reframing, Mistral's discretionary API-only ZDR, Augment's undocumented on-prem claims, and unverified student discounts.
- Hardened the link auditor with per-host politeness limits and fixed CI artifact uploads of hidden maintenance outputs.

No DOI is assigned to this release.

## 2.0.1 — 2026-07-14

- Increased the index's main reading text, explanatory details, and column headings for more comfortable use while preserving the compact research-table layout.
- Kept badges, filters, metadata, catalog records, and evidence classifications unchanged.

## 2.0.0 — 2026-07-14

- Refreshed coding and data-agent records against current first-party evidence through separate delegated review lanes with adversarial coordinator cross-checking.
- Clarified data-sensitivity classes, deployment dependencies, and the catalog's conservative suitability policy.
- Added schema-validated JSON, JSON-LD metadata, provenance, evidence dates, content and code licences, and release-level metadata.
- Added a reproducible agent-neutral maintenance protocol, deterministic builds, strict release validation, link auditing, and continuous quality checks.
- Redesigned the interactive index for clearer filtering, responsive use, and accessibility.

No DOI is assigned to this release.
