# AFTERMATH — Technical Architecture

This is the intended engineering direction, not a requirement to build every subsystem before the first playable milestone.

## Runtime

- Browser application hosted on GitHub Pages.
- JavaScript ES modules.
- HTML5 Canvas for the isometric world.
- HTML/CSS layers for menus, inspection, and management.
- No required server runtime for core gameplay.
- No external AI service or network dependency for NPC decisions.
- All asset and module paths must work under a GitHub Pages project-site base path.

## Separation of concerns

Keep simulation, world model, procedural generation, NPC AI, navigation, rendering, input, interface, and persistence as distinct responsibilities. Game rules should not live inside rendering code or DOM event handlers.

## Suggested structure

```text
/
├── index.html
├── manifest.json
├── README.md
├── SOURCE_OF_TRUTH.md
├── GAME_DESIGN.md
├── ART_DIRECTION.md
├── TECHNICAL_ARCHITECTURE.md
├── ROADMAP.md
├── css/
│   ├── main.css
│   ├── interface.css
│   └── mobile.css
├── src/
│   ├── main.js
│   ├── engine/ (gameLoop, simulation, camera, input)
│   ├── world/ (generator, terrain, grid, resources, pathfinding)
│   ├── colonists/ (generation, needs, personality, memory, relationships, AI)
│   ├── buildings/ (placement, construction, building data)
│   ├── systems/ (jobs, inventory, crafting, weather, events)
│   ├── rendering/ (renderer, isometric projection, sprites, animation)
│   ├── ui/ (HUD, build menu, building inspector, colonist panel)
│   └── saves/ (save manager, serialization)
└── assets/
    ├── terrain/
    ├── buildings/
    ├── characters/
    ├── vegetation/
    ├── objects/
    └── interface/
```

Adapt this structure as implementation clarifies responsibilities. Avoid empty abstractions created without a real use.

## Coordinates and projection

Simulation uses integer grid coordinates and world-space positions. For a conventional diamond grid with tile width `W` and height `H`, one possible projection is:

```js
screenX = (worldX - worldY) * (W / 2);
screenY = (worldX + worldY) * (H / 2);
```

Apply camera translation and zoom after projection. Centralize the inverse transform for touch selection and placement. Test forward and inverse transforms together. Multi-cell building footprints, walls, doors, rooms, and walkable cells remain logical data independent of sprites.

## Seeded generation

Use a deterministic pseudo-random number generator with explicit seeds; do not use unseeded `Math.random()` inside generation. Suggested stages:
1. Seed and world parameters.
2. Biome and environmental parameters.
3. Terrain, elevation, water, and vegetation.
4. Resources and traversal constraints.
5. Settlement location and access layout.
6. Building instances, footprints, interiors, contents, and condition.
7. Historical clues and local hazards.
8. Survivor group, backgrounds, and relationship graph.

Keep generation pure where practical. Record generator and schema versions in saves so future changes can be migrated deliberately.

## Simulation and rendering loops

Rendering follows display frames. Simulation advances on a separate fixed or controlled tick schedule. World time must not depend on frame rate. Pause and speed controls affect simulation time, not camera responsiveness. Clamp large elapsed-time gaps after tab suspension and bound work per frame to avoid blocking mobile browsers.

## Input and camera

Use Pointer Events where supported:
- One-finger drag pans.
- Pinch zoom uses the distance between two active pointers.
- Tap selects an object or tile.
- Gesture thresholds distinguish taps from drags.
- UI controls must not accidentally trigger world gestures.
- Camera bounds and zoom limits preserve useful navigation.

Test iPhone Safari safe areas, viewport resizing, orientation changes, touch cancellation, and pinch behavior.

## Navigation

Pathfinding uses logical traversability, not screen pixels. Represent blocked cells, doors, entrances, and movement costs in the world model. Movement interpolates between logical path nodes for rendering. Phase 1 needs enough pathfinding for survivors to reach the selected headquarters; richer navigation follows later.

## Persistence

Use IndexedDB for world saves. Persist:
- Save schema and generator versions.
- World seed and terrain state.
- Settlement and building instances.
- Selected headquarters.
- Survivor data and relationship graph.
- Arrival/initialization state and any simulation state required to resume.

Use explicit serialization rather than serializing live class instances or renderer objects. Keep transient visual state out of authoritative saves unless needed to resume an action. Add migrations or safe compatibility handling. A failed load must not silently overwrite an existing save.

## Performance

Cull offscreen content; avoid per-frame allocations in hot loops; cache static terrain/building layers where safe; bound particles and expensive effects; scale simulation work to active entities and relevant local areas; avoid unnecessary background work when paused or hidden. Profile on actual mobile hardware before claiming performance.

## Reliability tests

Test seed reproducibility, projection/inverse projection, tap selection at multiple zoom levels, pan/pinch gestures, building footprints and entrances, route reachability, save/reload equality, malformed-save handling, GitHub Pages asset paths, and iPhone Safari viewport/touch behavior. Record what was tested and the environment; never describe an unperformed test as verified.