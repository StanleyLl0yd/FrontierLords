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

World: one 21×21 clustered map generator with deterministic explicit seeds and random playable starts. Explore 225 cells, accumulate 130 wood and 180 gold, build one of each structure, retain two troops and allocate two hero upgrades by the end of turn 50. The rival wins at 62 claims unless the player wins on the same turn. Developed strategies should win in about 35–50 turns. Slow play should risk losing to time or the rival. Measure session duration on physical devices.

Owner policy: until players are announced, keep one format (v13, explicit Classic or Rival mode), generator and rule set. Replace unsupported or damaged saves with a fresh game and a short localized notice. Preserve concurrent-tab and storage-access protections. Automated qualification permits the next milestone while manual acceptance or release is pending.

Movement costs one action for plains and two for hills or forest, capped by remaining actions if positive. Direction buttons show the actual deduction. Each Scout rank adds one action starting next turn. Each Command rank adds one strength and reduces effective enemy strength by one for calculating losses on victory (one troop per four remaining strength, minimum zero).

Navigation: pan and zoom, center on hero, minimap with viewport indication; support mouse, keyboard and touch. Keep usable tile sizes on smartphones, accurate hit testing under camera transforms, and avoid accidental moves while panning. Minimap must respect fog of war. Normal touch swipes and mouse wheel scroll the page; an explicit touch map-pan mode enables dragging and pinch zoom, and Ctrl+wheel zooms with a mouse.

Implementation: retain native Canvas, ES modules and CSS; layered terrain, original sprites and overlays; cache static artwork where useful. No backend, runtime dependencies, external asset requests, telemetry or paid infrastructure. Include new assets in deterministic Pages packaging and content revision.

Acceptance: visually recognizable standalone fantasy strategy rather than prototype; consistent art across terrain and objects; both modes playable on desktop and physical smartphone, including camera/minimap; target 30–60 minute sessions; current saves restore with all 441 cells explored; deterministic tests, generation/reachability checks, fog and input regression tests, browser qualification and full repository security/quality audit pass. Owner visual and gameplay acceptance before release. Dedicated screen-reader acceptance remains out of scope; retain keyboard controls and text fallback.


## 1.1.0 living world and economic progression

Add one gold income per building level (base 1 plus farm, lumber mill and barracks levels), in addition to the existing food, wood and recruitment benefits. Development should accelerate resource goals even when ignoring victory prerequisites and site rewards.

Add deterministic exploration sites: caves (guarded by existing combat), treasure (gold), ruins (experience), and mines (a one-time resource haul; ongoing production and trade remain 1.2.0). Use distinct four-way reachable land cells outside the settlement and its immediate reveal area; up to three of each type, one near the start and the others seeded across the reachable world. Caves occupy existing encounter cells; other sites do not. New random games must contain at least one of each. The existing original site sprites identify discovered, unresolved sites; hidden sites never affect fog or minimap pixels. Resolved sites are clearly marked or removed.

A hero on a site can explicitly investigate it for one action after any encounter is resolved. Rewards: cave +4 gold after its existing guard, treasure +6 gold, ruins +3 experience, mine +2 gold and +6 wood. Instead, spend the same action to salvage 10 wood and forfeit the normal reward, including any ruin experience. Display the reward or risk before the action; caves require defeating their guard, and retreat remains possible. Resolve each site once, report the outcome as a localized exploration event, and preserve the result across reloads. Sites add decisions but do not replace the required buildings, troops, or upgrades. Retain the current core goals and map size. No new resource, backend or network request. Gold from exploration should offer a deliberate alternative to passive accumulation. Report completely idle turns and gold-only waiting in deterministic playtests; do not treat a mandatory victory checkbox as evidence of economic depth. This narrow gold-income correction is the only advanced economic change. Broader production, market and trade changes belong to 1.2.0.

Acceptance: verify current-format round trips in both modes and automatic recovery from invalid saves. Deterministic fixtures cover all four site types, reachable distinct placement, hidden and resolved state, legal action costs, cave retreat/combat, one-time rewards, round-trip saves and corrupted site lists, both scenario wins and no-build failure. Paired strategies on identical seeds, with no site rewards, must reach the 60 wood / 30 gold benchmark at least three turns earlier with building investment. Only developed runs should reach the final resource and combined targets before defeat; record results independent of mandatory building checks. Qualify actual Canvas/minimap fog, English/Russian controls and text fallback, mouse/touch interaction and phone/desktop screenshots; retain the full existing test suite.

## 1.2.0 settlement market

Develop both a farm and a lumber mill to open the settlement market. Each trade spends three hero actions anywhere outside encounters during play. Exchange 6 food for 2 wood or 2 gold, or 6 wood for 3 gold. A level 2 farm improves food exports to 3 units received. A level 2 mill improves wood exports to 5 gold. These specializations follow building investment and can coexist. No passive market payout or additional victory requirement.

Acceptance requires visible rates and unlock conditions in both languages, exact resource and action debits, blocked invalid trades, save restoration and paired runs showing a measurable benefit over waiting. Preserve the no-trade results as controls. Check the same six seeds in both modes and guard against resource-only waits on routes using the market.
