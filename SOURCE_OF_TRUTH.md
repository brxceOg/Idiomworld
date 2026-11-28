# AFTERMATH — Source of Truth

This is the authoritative record of agreed project direction. Update it when a design decision changes; implementation should not silently contradict it.

## Identity and experience

- Title: **AFTERMATH**
- Genre: post-apocalyptic colony management and survival simulation.
- Perspective: orthographic top-down tile map in the spirit of colony simulators; illustrated, hand-painted visual direction.
- Structure: open-ended colony survival, with no fixed ending.
- Primary platform: mobile browsers, especially iPhone Safari.
- Hosting: GitHub Pages.
- Core ambition: create a simulation that creates stories.

The initial scope is colony-first. The surrounding world should feel coherent and alive, but a fully simulated civilization is not required for early versions.

## Starting scenario: The Ruins

Eight survivors discover an abandoned settlement and decide to reclaim it.

- Starting biome is random.
- Map and settlement generation use a reproducible seed.
- The settlement contains multiple inspectable buildings with different strategic profiles.
- The player chooses one building as the initial headquarters.
- The eight survivors are generated as a connected group, not unrelated strangers.
- Survivor movement is collision-aware: solid exterior and partition walls cannot be crossed; routes must pass through real door openings.
- Survivors visibly open doors before crossing, walk through, and close them after clearing the doorway. This applies to initial arrival, room-to-room movement, and trips outside.
- The headquarters retains its generated condition, layout, contents, damage, and hazards. Selection does not magically repair or furnish it.
- Every starting building has a continuous four-sided exterior wall shell and connected interior partition walls that form fully enclosed rooms. Each exterior entrance and each interior opening has a visible door leaf aligned exactly to its wall segment; doors are guaranteed, never randomly omitted or drawn offset.
- Building choice must involve meaningful trade-offs; no archetype is universally best.

## Survivor generation

Use a hybrid approach: authored background frameworks combined with procedural traits, skills, memories, relationships, and personal details. Starting relationships must be interconnected and narratively plausible. NPC decisions must work offline without an external LLM or network service.

## World generation

Generate coherent regions rather than unrelated random objects. World ingredients include biomes, terrain, elevation, water, vegetation, weather, resources, ruins, abandoned settlements, roads, industrial remains, wildlife habitats, hazards, discoverable locations, and evidence of past events.

## Long-term gameplay direction

- Needs, mental state, health, injury, illness, and recovery.
- Jobs, work priorities, construction, repair, crafting, storage, and hauling.
- Personality, memory, relationships, social interaction, and personal histories.
- Food, farming, utilities, weather, seasons, and resource scarcity.
- Wildlife, ecological pressure, threats, conflict, and environmental events.
- Lore, artifacts, exploration, factions, trade, and discoveries.

These are long-term pillars, not commitments to implement every system in the first build.

## Colony map and construction gate

- The playable colony view is a top-down, tile-aligned map. Buildings occupy real grid cells; floors, walls, doors, furniture, and colonists share that same coordinate system.
- Interiors are rendered in-world, not as transparent overlays or separate abstract room cards. The selected/active structure uses a roof-hidden cutaway with opaque floors and walls so colonists and furniture are visible.
- During initial scouting, players may inspect the ruins and compare candidate headquarters, but construction and blueprint tools remain unavailable.
- Construction becomes available only after a headquarters is selected and the survivors take possession. New structures and additions are planned on the same grid and can connect to existing buildings.

## Construction principle

The intended construction loop is: player places blueprint → job becomes available → suitable colonist selects it → materials are gathered and transported → work progresses → completed structure becomes functional. Do not implement construction as an instant visual toggle when this system is introduced.

## NPC intelligence

Use needs- and priority-driven decision-making (utility-based or similarly explainable), influenced by personality, skills, relationships, memories, and context. Memory should shape opinions, relationships, dialogue, and future decisions. Avoid brittle sequences of scripted actions.

## Technical constraints

- JavaScript ES modules, HTML5 Canvas rendering, and CSS interface layers.
- Seeded procedural RNG; generation should be reproducible.
- Orthographic top-down square-tile grid separated from screen projection.
- Rendering and simulation loops are separate.
- IndexedDB for persistent world saves; localStorage may hold small preferences.
- Mobile controls: one-finger pan, pinch zoom, tap selection.
- Avoid relying on browser scrollbars for core game navigation.
- Pause, normal speed, and accelerated simulation controls when simulation speed is introduced.
- Consider mobile battery, memory, and thermal limits.

## Development practices

- Inspect the current implementation and read project docs before changing established systems or art.
- Preserve working mechanics, saves, approved art, and established UI unless explicitly asked to change them.
- Prefer focused, maintainable changes.
- Do not use placeholder art or mechanics as permanent substitutes.
- Never claim testing, visual verification, or deployment checks that were not performed.
- Commit to `main` unless another workflow is agreed.
- Verify GitHub Actions and Pages deployment before presenting an updated live link.
- Treat iPhone Safari as the primary compatibility target.

Exact map dimensions, balance values, simulation rates, and generation probabilities remain open for implementation and testing.

## Room planning and construction

Planning mode uses touch/mouse drag selection to define custom rectangular room footprints on the existing tile grid. Each plan has visible timber and stone requirements. Survivors harvest nearby world resources and deliver them to the plan before work progresses. Existing interior fixtures are selectable and dismantlable while planning; this is the foundation for a future full structure editor with placeable furniture, walls, doors, and fixtures.

## Survivor needs and shared facilities

- Every resident has a persistent sleep-need value that rises while awake and recovers while sleeping.
- Beds are physical fixtures. A bed supports up to three residents through three staggered eight-hour sleep shifts; a resident without an assigned bed accumulates unmet sleep need.
- Residents travel through the existing collision- and door-aware movement system to reach an assigned bed, sleep there, and resume their activities after their shift.
- The Needs dashboard is a separate colony-wide interface showing residents, bed capacity, sleep pressure, assignments, and shortages. Other necessities are added as their physical facility systems are implemented.

- When bed capacity is below the resident count, access rotates between residents each in-game day so limited sleeping opportunities are shared as fairly as possible; the dashboard continues to show the current shortfall.

- Camera zoom is gesture-only on touch devices: pinch with two fingers. Dedicated zoom-in and zoom-out buttons are intentionally omitted; the CENTER control remains for recentering the map.
