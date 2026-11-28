# AFTERMATH

A mobile-first, open-ended post-apocalyptic colony survival simulator. Its central ambition is to create a simulation that creates stories, not a game that simply hands the player a task list.

## The premise

Eight survivors discover an abandoned settlement and decide to reclaim it. The player explores a procedurally generated region, inspects the settlement's abandoned buildings, and chooses one as the colony's initial headquarters. The survivors travel there and take possession of it.

The selected building is inherited as it actually exists: its structural condition, rooms, furniture, equipment, damage, and hazards are preserved. Choosing a headquarters is the first major strategic decision.

## Design pillars

- Procedural worlds with coherent biomes, terrain, resources, ruins, weather, and traces of history.
- Buildings with distinct identities, useful contents, repair burdens, and meaningful trade-offs.
- Survivors with personalities, skills, needs, memories, backgrounds, and interconnected relationships.
- Construction, repair, logistics, health, food, and social systems that interact.
- Emergent storytelling driven by simulation rather than a predetermined ending.

## First playable milestone — The Ruins

1. Generate a seeded region with a random biome.
2. Generate an abandoned settlement containing several distinct buildings.
3. Allow the player to inspect condition, interior, contents, nearby resources, repairs, and hazards.
4. Let the player choose a starting headquarters.
5. Generate eight survivors with coherent backgrounds and interconnected relationships.
6. Show them travelling to and taking possession of the chosen building.
7. Save and reload the generated world and settlement state.

This first milestone establishes the world and starting colony; it is not yet the complete colony simulation.

## Platform and technology

- Primary: mobile browsers, especially iPhone Safari; desktop support where practical.
- Hosting: GitHub Pages.
- Planned foundation: JavaScript ES modules, HTML5 Canvas, CSS, seeded procedural generation, and IndexedDB saves.
- Rendering and simulation run separately so world time is not tied to frame rate.

## Project documents

- [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md) — authoritative decisions and constraints.
- [GAME_DESIGN.md](GAME_DESIGN.md) — gameplay, world, buildings, survivors, and systems.
- [ART_DIRECTION.md](ART_DIRECTION.md) — visual identity and asset standards.
- [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) — engineering direction.
- [ROADMAP.md](ROADMAP.md) — staged milestones and acceptance criteria.

**Guiding principle:** prefer systems that create believable consequences, remain understandable to the player, and leave room for unexpected stories.