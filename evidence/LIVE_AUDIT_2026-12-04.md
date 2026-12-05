# Live audit — December 4, 2026

This is a local 2.5.0 candidate on branch `agent/v2.5.0-2026-12-refresh`, not a published release. Baseline: commit `59f3dcc` (the published 2.4.0 release; full SHA in [`reverify-2026-12-04/decisions.json`](reverify-2026-12-04/decisions.json)). No push, tag, release, merge or deployment was performed. `release_ref` remains null.

## Result

- Baseline: 78 tools. Final: **80 tools**.
- All 78 tools were re-verified against current first-party sources. 77 remain displayed. **Sourcegraph Cody is removed**: Sourcegraph announced on 9 November 2026 that Cody reaches end of life on 31 January 2027. MAINTENANCE.md requires discontinued products to be removed, as Jules was in November; the prior record and the end-of-life evidence are kept in `decisions.json` (`removed_records`).
- 3 additions: LibreChat (self-hostable chat interface, MIT), MiniMax Code (MIT terminal agent; a November hold whose condition is now met) and SAS Viya Copilot (a November hold; its inference runs in a SAS-managed Azure OpenAI tenant even for on-premises Viya, so it is not appropriate for special-category data).
- Special-category routes: **52 configuration-required** on customer-controlled infrastructure, **28 not appropriate**, none ready without configuration. The two new routes come from LibreChat and MiniMax Code; no retained tool changed its special-category rating.
- 79 of 80 public records carry `verified: 2026-12-04`. Snowflake Cortex Code keeps its November date because its re-verification could not check every claim.

## Method

1. **Re-verification.** One agent per tool re-checked every field against current first-party product, documentation, pricing, privacy, DPA, trust, deployment and licence pages, and recorded short excerpts with locators. No tool was installed or run.
2. **Adversarial review.** A separate agent tried to refute every safety-relevant change (training default, retention, deployment boundary, suitability, special-category route, openness, licence, status). 60 re-verifications were reviewed this way: 21 confirmed outright and 39 with corrections. Across their field-level verdicts, 715 changes were confirmed, 76 corrected and 1 could not be checked; no change was refuted. The other 18 tools changed no safety-relevant field and are recorded as proposer-verified.
3. **Discovery.** Five lanes (IDE/editor, terminal/CLI, cloud/autonomous, local/self-hosted, data/notebook) screened 70 candidates: 1 addition, 4 holds, 65 not added. A separate re-check of the 27 November holds and leads produced 2 additions, 21 continued holds and 4 drops (including DataFoundry, on evidence hold since October). Each of the three additions went to its own refuting agent, which confirmed it with corrections.
4. **Integration pass.** One agent compared privacy judgments across all tools and raised 16 issues.
5. **Merge.** One agent per tool produced the final record from the proposal, the verdict, the integration resolutions and the owner defaults below. Refuted or unverifiable changes revert to the baseline value. Every final record passes the schema and the catalog's cross-field rules.

The refuters were tested with planted controls: real tools whose records were correct except for one field. The three Coding controls stated a training or retention default one step too favourably. All three refuters corrected that field, including one that also rejected its tool on scope as an app builder. The controls are not in any payload.

Machine-readable decisions, verdicts, merge logs, excerpts and source access records are in [`reverify-2026-12-04/decisions.json`](reverify-2026-12-04/decisions.json).

## Material judgments

- **Classification changes (4):**
  - Warp `no-train` → `opt-out`: on 17 November 2026 Warp removed from its documentation the statements that supported no training on relayed content.
  - Kimi Code CLI `trains` → `opt-out`: the kimi.ai terms (effective 5 November 2026) and privacy policy (updated 25 November) now offer a request-based training opt-out; training stays on by default.
  - Grok Build TUI `open-source` → `open-core`: version 2.0 runs Cursor's agent harness and has no published source or licence; only the legacy 1.x client is confirmed Apache-2.0.
  - Roomote's licence status `source-available` → `confirmed`: Apache-2.0 covers the whole repository.
- **Cursor renamed.** On 30 November 2026 Cursor became the Grok Build desktop app. Its record (`rca-cursor`) and the Grok Build terminal record (`rca-grok-build`) stay separate because the two products have different licences and special-category routes; each record cites the other.
- **GitHub Copilot's self-hosted route** was corrected: as proposed, its controls contradicted each other and could not be implemented as written.
- **Stalled maintenance (owner default for this cycle).** Aider (no commits since 22 May 2026) and the Tabby server (no commits since 30 June 2026; the vendor's site no longer mentions it) stay listed with an explicit stalled-maintenance warning; Tabby's confidence drops to medium. Poolside (no public CLI release since 14 August 2026) carries the same warning. All three are re-checked next cycle.
- **Runcell** stays `no` for personal data (owner default), with a clause explaining that Runcell's public pages offer no processor agreement, whereas Julius's terms refer to one.
- **Ollama local-only control.** Five configuration-required routes that rely on Ollama now carry the catalog's standard control (local-only mode, no `:cloud` models), because Ollama's cloud models remain reachable through the local API.
- **Labelling conventions left unchanged.** Data-handling labels still describe the default route for some tools and the best (local) route for others; writing one rule remains the owner's decision, so labels were changed only where evidence showed them to be wrong.

## Coverage limits

Verification means the dated public evidence was checked. It does not certify a customer's contract, institutional approval, runtime behaviour or every model and integration. JavaScript-heavy pages sometimes returned only navigation; agents then read official Markdown or raw documentation sources and recorded the access limits. Some surfaces that lanes routed to an existing record are not yet described in it (Claude in Google Sheets under Claude for Excel; Copilot in Excel Agent Mode under Microsoft 365 Copilot); they are queued for the next cycle.

## Local checks

- The dated migration (`scripts/apply_2026_12_04_refresh.py`) is idempotent: a second run left every canonical JSON file byte-identical.
- `build.py`: generated artifacts byte-stable. `validate_catalog.py`: pass after the link audit, including the cross-field rules; one expected warning for the null release reference. `git diff --check`: clean.
- Full URL audit: 2,308 unique URLs across 2,594 occurrences: 2,522 occurrences reachable, 61 restricted (bot blocks, not verification), none missing. The 11 network errors are all jasp-stats.org and jasp-services.com pages, which the audit client could not reach; all nine distinct URLs, re-fetched with curl the same day, returned HTTP 200 ([`reverify-2026-12-04/link_recheck.json`](reverify-2026-12-04/link_recheck.json)). The pages that the weekly CI audit reported as 404 in November (Tabby pricing, privacy and terms, an Amp news post, two Mistral Vibe pages, a Juggler README) are no longer cited.
- Maintenance harness (`maintenance/run_maintenance.py --mode release --skip-links`, the CI gate): every check passes except the release build's expected stop on the null release reference.
- `validate_catalog.py --release` is expected to fail only on the null release reference.

Publication remains a separate step that needs the owner's explicit approval.
