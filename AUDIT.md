# M4 repository qualification

## Current full-tree audit — 2026-12-23

**Audited source revision:** GitHub `main` at `dcf7ed082e5345a8ff4f0bbdd55899208011122d6b6341599c0b47e670ee69ba` (52 tracked files). The review covered every tracked workflow, document, license, manifest/lock, script, browser/runtime module, game module and test. Two non-overlapping Worker lanes reviewed runtime/data integrity and pipeline/supply chain; Reviewer independently verified the consequential gameplay/data-integrity finding. Historical evidence below remains useful for earlier revisions but is superseded where its release status conflicts with this section.

### Findings and disposition

| Finding | Evidence | Audit-PR disposition |
| --- | --- | --- |
| Random-map seed could make the exploration objective impossible. | Seed `905822282` produces only 5 four-way reachable land tiles. Their 3×3 reveal neighborhoods cover at most 21 of the required 45 cells. Reproduced from `src/map.mjs` on the audited revision; movement cannot leave that component in either mode. | Randomly created games now reject maps whose reachable land cannot reveal 45 cells. This check is UI-only; deterministic `newGame(seed, rival)` and deterministic map generation are unchanged, and restored v1–v3 saves are not filtered. This is a geometric reachability condition, not a guarantee of victory under every strategy. Regression coverage uses the reported seed and controlled browser entropy. |
| Required PR CI tested only GitHub's synthetic merge SHA, not explicitly the submitted head SHA. | The audited CI cloned `GITHUB_SHA`; for a pull request that is the merge result. | The existing required `tests` check now runs exact-head and merge-result Node/browser qualification in separate GitHub-hosted jobs. It fetches/verifies `github.event.pull_request.head.sha`; an isolated required-result job aggregates both outcomes. No repository rules or required-check settings were changed. |
| Manual Pages deployment did not run browser qualification before packaging. | The audited `pages.yml` ran unit tests then packaged/deployed; browser qualification existed only in CI. | The Pages build now runs the same packaged-site browser qualification after Node tests and before artifact packaging/deployment. |
| OpenCode dispatch task was stale and always invoked the model when owner-dispatched. | `tasks/current.md` still requested generating the already-integrated Canvas artwork; `opencode-agent.yml` only checked that the file existed. | The task is marked inactive and the workflow fails before OIDC/model use unless the first line is exactly `Status: active`. |
| Smoke success aggregation allowed a latent partial pass if the model list expanded. | The audited smoke job required only `passed > 0`, although it also counted failures. | The current single approved-model smoke requires exactly one pass and zero failures. |
| Release documentation overstated audit/acceptance currency. | The prior complete-tree note targeted `6a7828d…` (36 files); `ROADMAP.md` did not distinguish desktop evidence predating PR #39; `GAME_DESIGN.md` still described localization as planned. | This section records the 52-file audit target and known findings; roadmap/design wording now distinguishes prior desktop acceptance from current-build owner acceptance. |

No additional actionable security or save-codec defect was confirmed in the independent runtime/reviewer checks. AGPL-3.0-only is present; its text is byte-identical to the system AGPL-3.0 reference. Existing save validation, deterministic APIs, localization and original Canvas assets remain unchanged by the map fix.

### Verification boundaries and remaining release gates

- Audited-base PR #39 CI `51291723413`, exact-main CI `51291909673`, and Pages run `51291985971` were successful. The Pages run predates the new browser pre-deploy step; the audit PR's exact-head required CI must qualify the changed workflow and browser test before integration.
- Local current-tree tests excluding only `test/opencode-quota.test.mjs`: 78/78 pass. The full local run cannot pass that test because `jq` is absent; the documented GitHub Node 24 runner provides `jq`, and exact-head GitHub CI is the authority for that gate. No infrastructure or test workaround was installed.
- Browser qualification was not run locally because Chrome/Chromium is absent. It must pass in exact-head GitHub CI. Browser viewport/accessibility-tree checks do not constitute physical mobile or real screen-reader acceptance.
- The pre-existing quota guard rejects usage at/above 50%, but it is not an account-level hard spend cap and cannot account for other clients or concurrent usage. No repository OpenCode-agent, inference-smoke, or Pages workflow was dispatched for this audit; no provider billing settings were changed. Worker sessions used the configured OpenCode Go OAuth subscription and Reviewer used the dedicated Reviewer model. Provider-side billing/overage status was not independently inspected.
- LocalStorage saves remain user-editable and are not tamper-proof; concurrent tabs are checked but browser writes are not atomic. The pinned OpenCode packages are integrity-locked and installed with scripts disabled, but are not vendored or fully source-audited; `jq` remains a required system tool.
- Current-build desktop owner playtest, physical smartphone acceptance, actual screen-reader acceptance, and explicit final release acceptance remain pending. Do not publish 1.0.0 until the exact release revision is green and all mandatory owner/physical gates are recorded. No release is authorized by this audit.

This audit PR must retain protected integration, a signed commit, green required checks for both its exact head and merge result. Update persistent checkpoint issue #2 after integration with the final main SHA and check evidence.

---

## Historical audit baseline and findings

Reviewed the complete tracked tree at main 6a7828dc221fc6e09fefd9b42f15d7c5b27837cf9e5803757d911f86e1d0dd10 (36 files), plus subsequent remediation changes. Scope is the current repository snapshot, not historical commits, the operating system, GitHub service internals or upstream dependencies' source.

## Evidence and findings

| Area | Result |
| --- | --- |
| All four workflows | Owner-only dispatch gates for Pages/OpenCode, read-only checkout, exact SHA checks, bounded execution, masked short-lived token exchange and tool-denied candidate generation. Token-bearing commands not executed during audit. |
| Supply chain | Direct action version tags were pinned to exact SHA values observed in successful runs 51082989536 and 51050815385. The Pages upload composite was replaced by a deterministic allowlisted tar packaging script and the exact upload-artifact SHA resolved in run 51084808427. Archive format, name and retention match the successful run; replacement deployment 51265672713 passed on exact main 923370a19e01742fe4b9c55de63215efef6cdbfb770f59b543032748ffb1e983. OpenCode CLI and its eleven optional platform packages are fixed by a registry integrity lock; both workflows now install with npm ci and scripts disabled, using the qualified Linux x64 baseline binary. This pins packages but does not vendor or audit upstream code. |
| Governance | Ruleset 30226033 is active on the default branch, verified via GitHub API: no bypass, PR required, GitHub Actions tests required, strict up-to-date policy, deletion and non-fast-forward blocked. Zero human approvals is intentional for the solo-owner workflow. Protected integration confirmed by PR #31. |
| Runtime | Reviewed all six public files (HTML, CSS, app, translations, storage and art) and six src modules; no external runtime dependencies, network calls, telemetry, dynamic code evaluation or HTML injection observed. Restrictive CSP; GitHub Pages shared origin means localStorage is not an isolation boundary from other same-origin applications. |
| Data integrity | Validated strict bounded versioned codec, deterministic map reconstruction, combat reward uniqueness, v1/v2/v3 compatibility, and local save collision checks. Local storage is not tamper-proof and simultaneous writes are not atomic. |
| Accessibility/usability | Found canvas failure stopped rendering, border click offset, narrow layout and sticky HUD focus concerns. PR #29 handles no-context text fallback, content-box pointer mapping, narrow layout and scroll padding, and rechecks storage immediately after encoding. Full screen-reader and mobile acceptance remain outstanding. Owner desktop gameplay accepted both modes (issue #2 comment 7982075634). |
| Original assets | Candidate from DeepSeek reviewed in full, SHA256 c89e45fff280b65b72afb640a3477f6b7e1aa111a146c40fe7889672ae2ae06c unchanged. Fog has no hidden terrain rendering; clipped deterministic original artwork. |
| Tests | Reviewed all 15 existing test files, covering map, economy, settlement, combat, upgrades, deterministic scenarios, saves, assets, HUD and artwork. PR #29 adds three regression tests; 66/66 pass. Independent deterministic 512-game exercise: 27,060 changed states round-tripped exactly, 510 terminal games; this is integrity qualification, not universal solvability or physical gameplay. |
| Docs/tasks | AGENTS, ROADMAP, GAME_DESIGN, README, tasks/current reviewed. No explicit license in tracked tree; do not assume open-source license. |

Pages run 51082989536 published exact reviewed main. Live desktop browser restored previous seed 7 Rival save (turn 2, food 13, wood 0, gold 1, farm 2, hero 5,6), rendered new map/legend in Russian, advanced to turn 3 (food 16, wood 2, gold 2, rival 2/24), and restored it again after reload. PR #29 head ad651f7c9d61486ced3ba7a351b655869bdd18a48638b296c04d729774133265 passed CI 51083607328 before merge.

## Historical release gate

Do not publish 1.0.0 until exact final main is green, Pages is verified, protected integration and supply-chain requirements are resolved or explicitly accepted by the owner, and current gameplay and accessibility acceptance is recorded. No paid overage. No automatic release.

PR #30 exact head 63468753a292a7ada444d679c3810a2f51a05f6f7cb69805d88874c929437be9 passed CI 51083997277. Main 9744f8afac9cab65fbe6b17a390ac055e3f5b9f64c9712e08ae27c4ed90d0934 passed CI 51084628312 and Pages 51084808427 with the pinned direct Actions.

Owner desktop acceptance: Classic seed 42 won on turn 15 (83 explored tiles); Rival seed 42 won on turn 16 (81 explored, rival 16/24). No further balance change indicated by these runs. Pages packaging tests on Linux: deterministic archive, exact file bytes, regular files only, extraneous file exclusion and symlink rejection. Full suite 68/68 locally. Actual deployment passed; published v7 restored seed 7 Rival turn 3, Russian localization and Canvas. Physical accessibility remains pending.

OpenCode lock candidate: CI 51265822706, artifact 17633578220, archive SHA256 e211172c7298f7ed75fa7723353c229fd55c352ccb97f2093f21252bc1985870, verified candidate contents. Read-only CI 51266010829 installed the exact lock with lifecycle scripts disabled and returned opencode v2.6.6 from the Linux baseline binary, without OIDC or inference. Both dispatch workflows preserve the explicit DeepSeek Flash primary and small model; no Luna fallback configured. Full local suite 70/70. A new inference smoke is still pending; no new model requests were made for this qualification.

Browser qualification PR #34: Chrome on GitHub runner, exact packaged game, no extra runtime or test package dependencies. CI 51267186165 passed viewport coverage 320x568, 390x844, 844x390, 768x1024 (touch emulation), 1280x720 (keyboard), RU rendering, horizontal overflow, save restoration and accessible table headers. Both null and throwing Canvas context variants retained text map and touch controls. Earlier failed experiments were test isolation/desktop scrollbar assertions and a slow runner startup, not game regressions. Real physical mobile and actual screen-reader acceptance remain pending.

Quota preflight in both OpenCode workflows rejects missing, malformed, non-ok or 50%-or-higher usage in any rolling, weekly or monthly Go window before inference. The two workflows share a concurrency group to prevent overlapping runs in this repository. This conservative guard cannot guarantee account-level quota exclusivity or prevent usage by other clients; no billing settings changed.

Independent review follow-up: fixed v1–v3 scenario rules in src/rules.mjs; game, combat, settlement, save validator and UI share values. English/Russian text uses stable IDs and parameterized progress/cost labels. Source imports are canonical; deterministic packaging hashes the staged original files and applies one revision to the full module graph and HTML entry assets. Differential execution against the exact previous six core files: 43,714 states across 256 seed/mode combinations, equal states and byte-identical encoded saves. 73 local tests passed. Browser and Pages qualification pending exact PR/main. Save provenance is not authenticated; the game remains a local single-player app. No license was chosen without owner direction. Solo ruleset remains unchanged. Guarded OpenCode smoke 51267817820 passed; quota headroom verified, only DeepSeek Flash in the workflow log. No further inference needed for this refactor.

Owner selected a free strong-copyleft license: GNU AGPL v3 only. Full license text included in the repository and Pages package; game links to the license and public source. Third-party tooling retains its own licenses. No release authorization implied.
