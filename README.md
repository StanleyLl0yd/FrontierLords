# FrontierLords
Turn-based fantasy settlement strategy with RPG and exploration elements

Progress is saved automatically in the current browser and restored after reloading. Save now retries or replaces a blocked local save with confirmation. Restarting a scenario asks before replacing progress. Saves are local, versioned, and validated; they are not cloud backups or tamper-proof.

Choose a map seed from 0 to 4294967295 before starting a new scenario. Seed 42 is the original map. The seed is stored in existing version 1 saves; starting a new scenario requires confirmation.

### Scenario modes

Classic keeps the original rules and v1 save format. Rival Frontier adds a deterministic opponent that claims one adjacent unexplored land tile per turn (up to two starting with turn 8), preferring forest or hills. The first claim starts at the edge of the map; if surrounded, the rival can start from a new edge tile. Exploration blocks expansion; entering and clearing a rival tile removes its claim. The rival wins at 24 claims unless the player achieves victory on that turn. Rival saves use v3. Existing v2 saves load without progress loss and use the stronger rival rules on subsequent turns; classic v1 saves are unchanged. Both modes support the map seed selector, English/Russian, keyboard movement when the map is focused, and a text alternative to the terrain map.

