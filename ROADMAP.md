# Roadmap
- M0: secure agent pipeline and deterministic CI operational; delegated generation verified. Direct action references pinned; active default-branch ruleset requires PR and current green CI, blocks force-push/deletion, no bypass. Pages packaging no longer uses a mutable nested action; replacement deployment passed. OpenCode CLI dependencies locked with integrity and lifecycle scripts disabled; binary qualification passed; guarded inference smoke passed (51267817820). Remaining limitations are tracked in AUDIT.md.
- M1: playable vertical slice completed; published scenario accepted by owner.
- M2: buildings, recruitment, encounters, combat and upgrade choices integrated and published; owner reported gameplay. Balance remains provisional.
- M3: versioned local saves, scenario variety, rival AI, accessibility and localization implemented; owner won both modes. Full accessibility qualification remains before release.
- M4 (active): resource HUD, grouped settlement controls, original visual polish, rival balance and full current-tree audit implemented. Owner desktop gameplay accepted both modes. Rules consolidation, stable translation IDs and automatic staged asset revision implemented without gameplay or save-format changes. Owner-approved AGPL-3.0-only license included. Physical mobile and screen-reader accessibility acceptance and 1.0.0 pending.

No paid overage. No automatic release before acceptance. Persistent checkpoint: issue #2.

## Owner release requirement: map selection
Owner advanced this release requirement to the current playtest build: remove the editable seed selector from the player-facing UI. Generate a random valid seed for a fresh game or a confirmed new scenario in either mode; retain the selected scenario mode. Restore the exact saved seed and progress on reload, including existing v1–v3 saves; canceling a restart must leave the current game untouched. Retain deterministic explicit-seed APIs and fixtures for automated testing. Qualify new-game randomness, absence of editable seed selection in the release UI, save restoration and cancel behavior before release. A read-only map identifier may remain for diagnostics.
