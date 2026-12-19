# Coding Agents reader review · 19 December 2026

OpenAI Codex prepared this local interface update from commit `1daa4f49d9e5b904db824f4c73c9de945d996376`. No human sign-off or publication is recorded here.

## Scope

All 80 records, IDs, verification dates and ratings in `tools.json` and `docs/tools.json` are unchanged. Both files have SHA-256 `72ae03b3b633f19697c5d19ebbef9046a405d09406149f203be5b6346bed71bc`. The reader continues to cite the published 2.5.1 dataset and its existing release reference. This work creates no new catalogue release. The related sites and the collection homepage are unchanged.

The selected data class survives search, filtering, shortcuts that do not explicitly select a class and in-page record links. Clear filters preserves the query and class. A fresh record link carries only an ID. An exact name suppressed by filters gives an explanation. Other keyword mentions require a separate action. A user can choose to see the named record without applying the filters while keeping the selected class.

## Reading the numbers

The data distinguishes 53 local clients or deployments from 52 configurable, institution-controlled routes for special-category data. Of those routes, 38 specify local inference and 14 specify a controlled endpoint. The general local or self-hosted handling label also appears on 38 records. The two sets share 31 records. The interface keeps these criteria separate. No special-category entry is scored suitable without conditions. The 28 marked unsuitable remain visible with a warning when the class is chosen.

Fourteen selected education or research plan descriptions have text digests. A changed description is excluded until reviewed. Check the original offer and its eligibility requirements.

## Source availability

The independent network check covered 2,594 occurrences and 2,308 distinct URLs. The first run recorded 2,246 reachable, 51 restricted, nine network errors and two missing. Plain HTTPS rechecks yielded responses for the nine JASP URLs and sixteen MathWorks URLs. The remaining 35 restricted addresses were at Julius, Zencoder and Snowflake. A response or a confirmed service identifier does not validate the contents or contractual terms.

The two historical addresses returned 404 again. Both are retained as text in the source list. The reader offers the [JetBrains guide to Junie in an IDE](https://www.jetbrains.com/help/ai-assistant/junie-agent.html) and the [KNIME guide to configuring the K-AI provider](https://docs.knime.com/admin/instance-setup/bring-your-own-kai-model) as context. Both links were already cited in the relevant records. These documents cover narrower or newer material. They cannot establish all of the original claims. The [December 18 release notes](../CHANGELOG.md) record the editorial decisions still needed.

This was an interface and link check. It did not repeat the [full vendor evidence review](LIVE_AUDIT_2026-12-04.md) or test handling of real data by vendors. Each entry keeps its original evidence date.

## Repeatable checks

- The deterministic build, preview validator, strict validation of the existing dataset, schema checks, 54 Python tests and seven synthetic maintenance scenarios passed.
- The [reader suite](../maintenance/check_reader.cjs) passed on local files and loopback HTTP in Chromium 160 and WebKit 27.2 on macOS, and Firefox 151 in a local Linux container. Each run covered 80 direct links, 205 identity searches, 764 combinations of filters and classes, 240 expanded record checks and 14 layout widths.
- Additional Chromium checks inspected 18 widths from 320 to 1,920 pixels. Chromium and WebKit exercised touch controls, fresh direct links and the no-JavaScript fallback. The page links to the catalogue JSON when scripts are unavailable.
- Automated axe checks found no violations in five selected states at each of two viewport sizes. Manual assistive-technology and real-device experience still need human judgement.
- The browser suite blocks external requests and logged no attempted external loads while filtering. Vendor links were checked separately. No issue, pull request, deployment or release was created.

See the [reader test instructions](../maintenance/README.md#checking-the-interactive-reader). The external URL check still has unresolved results. A strict structural pass alone does not clear them.
