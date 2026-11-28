# AFTERMATH — Development Roadmap

Each phase should produce a coherent, testable result. Scope can evolve, but the first playable milestone must retain headquarters selection and survivor inheritance.

## Phase 1 — The Ruins: world and headquarters selection

**Goal:** generate a region and abandoned settlement, let the player choose a building, and show the eight survivors taking possession.

Deliverables:
- Isometric grid, camera, pan, pinch zoom, and tap selection.
- Seeded procedural map and random biome.
- Terrain, environmental features, and basic resources.
- Abandoned settlement with multiple distinct building archetypes and generated instances.
- Building condition, footprint, interior layout, fixtures, contents, hazards, and repair requirements.
- Inspection that distinguishes known facts from unknowns.
- Strategic building trade-offs based on generated facts.
- Eight survivors with coherent backgrounds and interconnected relationships.
- Simple pathfinding and visible travel to the selected headquarters.
- Arrival/possession sequence.
- IndexedDB save and reload.
- Mobile-first interface suitable for iPhone Safari.

**Acceptance:** generate a world, inspect and compare several buildings, select a headquarters, watch all eight survivors reach and inherit it in its actual condition, then save and reload that state.

**Out of scope:** full autonomous colony AI, complete construction economy, crafting chains, advanced combat, fully simulated factions, and a complete ecosystem.

## Phase 2 — People and daily life

Needs and personal priorities; personality and skill effects; routines; utility-based job selection; navigation and object interaction; relationship-driven social behavior; event-based memories and simple dialogue; explanations of current activity and decision reasons.

## Phase 3 — Building, repair, and logistics

Build and repair blueprints; work priorities; material requirements and hauling; stockpiles and inventory locations; construction progress; furniture, rooms, doors, utilities, and access rules; salvage and deconstruction.

## Phase 4 — Colony health and social simulation

Food, water, rest, shelter, temperature, hygiene, recreation; injuries, illness, medical care, and recovery; mental state and stressors; deeper relationships, memories, opinions, social events, conflict, cooperation, and morale.

## Phase 5 — Survival and ecology

Farming and food processing; weather and seasons; wildlife habitats and behavior; scarcity and resource renewal; contamination, accidents, disasters, threats, defense, and raids; local ecological feedback.

## Phase 6 — History and the wider world

Procedural histories; abandoned-location lore; artifacts, journals, records, and discoveries; nearby factions and settlements; exploration, trade, diplomacy, conflict, and broader world events with limited offscreen simulation.

## Ongoing quality requirements

Every phase should preserve saves through explicit versioning and migration, remain usable on mobile browsers, avoid browser-native scrolling for core world navigation, keep simulation separate from rendering and UI, use reproducible seeds, include focused tests, and update project documents when decisions or scope change.