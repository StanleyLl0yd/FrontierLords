# Frontier Lords
A compact single-player turn-based fantasy settlement strategy with RPG exploration. Start with a frontier village and one hero. Each turn allocate resources, build, explore, recruit or defend; end turn resolves production and threats. A seeded grid map has fog of war, terrain and encounters. Resources: food, wood, gold. Hero gains experience and chooses upgrades. Combat initially uses transparent deterministic strength calculations with meaningful retreat choices. Win by securing the frontier objective; lose if settlement falls. Target 30–60 minute sessions. Desktop browser first, responsive controls, localized in English and Russian. Local versioned saves; no accounts or telemetry. Original setting and artwork. Initial numbers are provisional and must be playtested.

## 1.0.5 visual world expansion (owner-approved)

Art direction: original detailed painterly 2D medieval fantasy, natural proportions, restrained natural colors, soft shadows and coherent lighting. Classic fantasy strategy artwork is a stylistic reference only; do not copy third-party assets or recognizable franchise designs. Record asset provenance and licensing. All distributed assets must be compatible with AGPL-3.0-only distribution.

- Forests: varied tree silhouettes, species, density, canopies and shadows; irregular natural edges.
- Meadows: varied grass, flowers, stones and subtle ground texture.
- Hills: readable relief, slopes, rocky outcrops and shading.
- Water: organic shorelines, depth, reflections and waves.
- Terrain: visually continuous transitions across logical square cells; deterministic visual variation independent of gameplay randomness.
- Hero and rival: distinct recognizable character figures rather than abstract markers; clear selection and position at all zoom levels.
- Settlement: houses, fortifications and visible development reflecting existing state.
- Future objects: original cave entrances, treasure chests, ruins and mines, prepared as reusable art; interactive mechanics deferred to 1.1.0. Do not show misleading interactive objects in 1.0.5.
- Fog: natural shading without revealing hidden terrain or objects. Maintain legibility and text fallback.
- UI: coherent fantasy presentation with clear resource values, controls and readable contrast.

World: target 21×21 for new games (441 cells versus 121 in 1.0.0). Preserve square logical grid, random map selection and deterministic explicit seeds. Qualify reachable objectives and meaningful exploration. Rebalance new-game rules through a separate versioned profile; preserve old map dimensions, seeds, rules and progress when restoring v1–v3 saves. Do not silently migrate legacy worlds to larger maps. All versioned worlds remain frozen: v1–v3 use the original 11×11 generator and rules; v4–v5 use the original 21×21 generator and expanded rules; v6–v7 use clustered 21×21 terrain with the same expanded rules. v8–v9 retain that generator and add a frontier-strength objective: explore 150 cells, accumulate 60 wood and 30 gold, build one of each structure, retain two troops and allocate two hero upgrades before turn 60 (rival limit 60). New games use deterministic smooth elevation/moisture fields and filter seeds against the active exploration target. All older saves retain their original conditions. Deterministic developed strategies must win both scenarios while a no-building strategy must fail. Physical session-duration acceptance remains pending.

Navigation: pan and zoom, center on hero, minimap with viewport indication; support mouse, keyboard and touch. Keep usable tile sizes on smartphones, accurate hit testing under camera transforms, and avoid accidental moves while panning. Minimap must respect fog of war. Normal touch swipes and mouse wheel scroll the page; an explicit touch map-pan mode enables dragging and pinch zoom, and Ctrl+wheel zooms with a mouse.

Implementation: retain native Canvas, ES modules and CSS; layered terrain, original sprites and overlays; cache static artwork where useful. No backend, runtime dependencies, external asset requests, telemetry or paid infrastructure. Include new assets in deterministic Pages packaging and content revision.

Acceptance: visually recognizable standalone fantasy strategy rather than prototype; consistent art across terrain and objects; both modes playable on desktop and physical smartphone, including camera/minimap; target 30–60 minute sessions; legacy saves restore unchanged; deterministic tests, generation/reachability checks, fog and input regression tests, browser qualification and full repository security/quality audit pass. Owner visual and gameplay acceptance before release. Dedicated screen-reader acceptance remains out of scope; retain keyboard controls and text fallback.


## 1.1.0 living world (next milestone)

Add deterministic exploration sites to new worlds only: caves (guarded by existing combat), treasure (gold), ruins (experience), and mines (a one-time resource haul; ongoing production and trade remain 1.2.0). Use distinct, reachable land cells outside the settlement and its immediate reveal area. The existing original site sprites identify discovered, unresolved sites; hidden sites never affect fog or minimap pixels. Resolved sites are clearly marked or removed.

A hero on a site can explicitly investigate it for one action after any encounter is resolved. Display the reward or risk before the action; caves require defeating their guard, and retreat remains possible. Resolve each site once, report the outcome as a localized exploration event, and preserve the result across reloads. Sites add decisions but do not replace the required buildings, troops, or upgrades. Retain the current core goals and map size. No new resource, backend or network request. Gold from exploration should offer a deliberate alternative to passive accumulation. Report completely idle turns and gold-only waiting in deterministic playtests; do not treat a mandatory victory checkbox as evidence of economic depth. Freeze v1–v9 rules. Broader production, market and trade changes belong to 1.2.0.

Acceptance: new save versions freeze the generation and site rules; every v1–v9 save loads with identical rules, map and progress and no retroactive sites. Deterministic fixtures cover all four site types, reachable distinct placement, hidden and resolved state, legal action costs, cave retreat/combat, one-time rewards, round-trip saves and corrupted site lists, both scenario wins and no-build failure. Qualify actual Canvas/minimap fog, English/Russian controls and text fallback, mouse/touch interaction and phone/desktop screenshots; retain the full existing test suite.
