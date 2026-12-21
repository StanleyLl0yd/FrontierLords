# M2 combat and encounters
Return only complete JavaScript ES module source for src/combat.mjs. No markdown, tools, dependencies or network.
Pure functions:
encounterAt(seed,x,y): seed uint32, x/y integers 0..10. Return null or {strength:integer 2..8,rewardGold:integer 2..5,experience:integer 2..5}. Deterministic integer hash of seed and coordinates. No encounters in central 3x3 (x/y 4..6); approximately 15% elsewhere. Caller filters water and tracks resolved coordinates. No global mutable state.
resolveCombat({troops,level,enemyStrength}): troops integer 0..9, level 1..5, enemyStrength 2..8. Player strength = 2*level+2*troops. Victory if >= enemyStrength. Return {victory,troopLosses,playerStrength}; victory losses min(troops,floor(enemyStrength/4)), defeat losses min(troops,ceil(enemyStrength/3)). No mutation or random draws. Caller handles rewards, defeat and retreat; no state integration in this task.
Throw RangeError for invalid numeric inputs. Keep small and deterministic. Independent tests will verify bounds, distribution, central safe area and all combat combinations. Balance numbers provisional pending playtesting.
