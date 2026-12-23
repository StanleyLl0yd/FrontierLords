# M4 repository qualification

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

## Release gate

Do not publish 1.0.0 until exact final main is green, Pages is verified, protected integration and supply-chain requirements are resolved or explicitly accepted by the owner, and current gameplay and accessibility acceptance is recorded. No paid overage. No automatic release.

PR #30 exact head 63468753a292a7ada444d679c3810a2f51a05f6f7cb69805d88874c929437be9 passed CI 51083997277. Main 9744f8afac9cab65fbe6b17a390ac055e3f5b9f64c9712e08ae27c4ed90d0934 passed CI 51084628312 and Pages 51084808427 with the pinned direct Actions.

Owner desktop acceptance: Classic seed 42 won on turn 15 (83 explored tiles); Rival seed 42 won on turn 16 (81 explored, rival 16/24). No further balance change indicated by these runs. Pages packaging tests on Linux: deterministic archive, exact file bytes, regular files only, extraneous file exclusion and symlink rejection. Full suite 68/68 locally. Actual deployment passed; published v7 restored seed 7 Rival turn 3, Russian localization and Canvas. Physical accessibility remains pending.

OpenCode lock candidate: CI 51265822706, artifact 17633578220, archive SHA256 e211172c7298f7ed75fa7723353c229fd55c352ccb97f2093f21252bc1985870, verified candidate contents. Read-only CI 51266010829 installed the exact lock with lifecycle scripts disabled and returned opencode v2.6.6 from the Linux baseline binary, without OIDC or inference. Both dispatch workflows preserve the explicit DeepSeek Flash primary and small model; no Luna fallback configured. Full local suite 70/70. A new inference smoke is still pending; no new model requests were made for this qualification.

Browser qualification PR #34: Chrome on GitHub runner, exact packaged game, no extra runtime or test package dependencies. CI 51267186165 passed viewport coverage 320x568, 390x844, 844x390, 768x1024 (touch emulation), 1280x720 (keyboard), RU rendering, horizontal overflow, save restoration and accessible table headers. Both null and throwing Canvas context variants retained text map and touch controls. Earlier failed experiments were test isolation/desktop scrollbar assertions and a slow runner startup, not game regressions. Real physical mobile and actual screen-reader acceptance remain pending.

Quota preflight in both OpenCode workflows rejects missing, malformed, non-ok or 50%-or-higher usage in any rolling, weekly or monthly Go window before inference. The two workflows share a concurrency group to prevent overlapping runs in this repository. This conservative guard cannot guarantee account-level quota exclusivity or prevent usage by other clients; no billing settings changed.
