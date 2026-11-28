# AFTERMATH — Game Design

## 1. Design goals

AFTERMATH should make the player care about a place because of what has happened there and who is trying to survive in it.

- Emergence over scripting: systems create the conditions for stories without dictating every beat.
- People have agency: survivors are individuals, not interchangeable worker units.
- Places have identity: layout, damage, contents, and surroundings tell a story.
- Choices have trade-offs: short-term convenience can create long-term costs.
- Legibility: the player can inspect why a place is useful or dangerous.
- Mobile-first interaction: exploration and management work comfortably with touch.

## 2. Opening scenario — The Ruins

Eight survivors reach an abandoned settlement in a procedurally generated region. They have a shared history: family, friendship, former colleagues, mentorship, debts, rivalries, and unresolved tensions may connect them.

The opening sequence:
1. Introduce the region and its biome.
2. Let the player explore the abandoned settlement.
3. Allow individual buildings to be tapped and inspected.
4. Present condition, layout, contents, potential, and known risks.
5. Let the player select the initial headquarters.
6. Show survivors travelling there and taking possession.
7. Their routes must respect solid walls and use actual doorways. A survivor pauses to open a closed door, crosses the threshold, and closes it after passing; this applies to entering/exiting buildings and moving between rooms.
7. Begin the colony with the building in its actual inherited state.

There is no predetermined ending. The first challenge is making a place survivable.

## 3. Procedural region

Each world has a seed. The same seed should reproduce the same initial map and generated settlement, subject to a recorded generator version.

World ingredients:
- Biome and climate, vegetation, water availability, and seasonal pressures.
- Terrain, elevation, slopes, obstacles, rivers, ponds, and traversable routes.
- Resources such as salvage, stone, timber, metals, fuel, and food sources.
- Ruins, roads, abandoned settlements, infrastructure, and industrial remains.
- Weather, exposure, contamination, fire or flood risk where appropriate.
- Wildlife habitats and discoverable locations.
- Historical clues in building use, damage, abandoned supplies, records, and settlement layout.

Generation should create plausible clusters. A warehouse should make sense near access routes or industrial remains; a farmhouse should have land that could plausibly have been cultivated.

## 4. Abandoned buildings and headquarters selection

The settlement contains multiple reclaimable buildings. The player selects one as the initial headquarters; other buildings remain available for later use.

Each generated building instance should define:
- Footprint, interior layout, rooms, and access routes.
- A continuous four-sided exterior wall shell, plus connected interior partition walls that form enclosed rooms.
- Every exterior entrance and every interior doorway has a correctly aligned, visible door leaf. Door openings are cut into the exact wall segment they belong to; no floating, offset, or missing entrance doors.
- Structural integrity and damage by component where useful.
- Roof, walls, floors, doors, and window condition.
- Existing furniture, fixtures, equipment, and storage.
- Salvageable materials and abandoned items.
- Nearby resources, paths, roads, and terrain.
- Environmental exposure and known or concealed hazards.
- Repair requirements and potential future uses.
- Evidence of former occupants and past events.

Inspection must distinguish **observed facts**, **estimates**, and **unknowns**. Concealed conditions can be discovered through survivor skills or later investigation; do not reveal information characters could not plausibly know.

### Building archetypes and trade-offs

Archetypes are guidelines, not fixed templates. Each instance varies in condition, footprint, layout, contents, and exact potential. No archetype should always be optimal.

#### Farmhouse

**Advantages:** often near open cultivable land; may have a kitchen, pantry, well, shed, tools, or agricultural equipment; outdoor space can support gardens, livestock, and work areas.

**Disadvantages:** may be isolated from roads and salvage; exposed roof and walls can require substantial repair; food stores may be spoiled or depleted; open land can be difficult to defend; storage may be limited.

**Strategic identity:** strong long-term food production and self-sufficiency potential, but the starting position may be exposed or remote.

#### Warehouse

**Advantages:** large interior floor area and storage potential; may contain shelving, workbenches, loading equipment, crates, tools, or salvage; often has road or industrial access; supports workshops and organized production.

**Disadvantages:** large spaces can be hard to heat, light, secure, or repair; few private rooms or domestic fixtures; contamination, unstable shelving, damaged machinery, or hazardous stock may be present; living and food-preparation areas may need to be created.

**Strategic identity:** logistics and production hub with useful space, but potentially poor immediate living conditions.

#### Motel

**Advantages:** multiple small rooms can provide sleeping spaces and privacy; may contain beds, bathrooms, furniture, appliances, and basic amenities; rooms can be repurposed for storage, medical care, and work; lobby or dining area may become communal space.

**Disadvantages:** many doors, windows, and fixtures create maintenance demands; rooms may have different damage or safety issues; limited open floor area constrains workshops and bulk storage; roadside location may increase exposure.

**Strategic identity:** convenient early shelter with room for people, but less efficient for large-scale production and storage.

#### Future archetypes

Possible additions include a clinic, school, fire station, roadside diner, workshop, apartment block, bunker, ranger station, or municipal building. Each must have a recognizable former purpose and corresponding benefits, liabilities, and narrative clues.

### Fairness and balance

- Trade-offs should span space, safety, repair burden, amenities, access, resources, and expansion.
- Condition can matter as much as type: a damaged motel may be a worse shelter than a partitioned, well-preserved warehouse.
- Do not reduce the choice to one opaque numerical score.
- Hidden risks should have fair clues or a way to investigate them.
- The chosen headquarters is not necessarily the colony's only base forever.

## 5. The eight survivors

Use authored background frameworks plus procedural variation. Each survivor may have a name, age, appearance, background, skills, personality, needs, health, memories, relationships, fears, preferences, and goals.

Group generation requirements:
- Every survivor has at least one meaningful connection to another member.
- The group has a plausible shared reason for arriving together.
- Relationships may be positive, negative, mixed, or uncertain.
- Backstories and relationships agree on shared events and chronology.
- Connections should later affect social behavior and decisions.

The first build can show names, concise introductions, and key connections. Full autonomous social simulation is later work.

## 6. Taking possession

After the player confirms a building:
- Mark it as the initial headquarters.
- Give all eight survivors the destination.
- Move them using traversable routes and obstacles.
- Make their arrival visible and staged.
- Have them gather outside, enter accessible rooms, or take simple arrival positions.
- Preserve the building's generated damage, fixtures, contents, and hazards.
- Save the headquarters selection and survivor arrival state.

Full autonomous work AI is not required for this sequence.

## 7. Long-term colony systems

- **Needs:** food, water, rest, shelter, temperature, hygiene, safety, social contact, recreation, and psychological pressures.
- **Jobs:** priorities, skill, urgency, distance, needs, relationships, and personal tendencies influence work selection.
- **Construction:** blueprints, material requirements, hauling, work progress, repair, and functional completion.
- **Inventory:** items have locations, quantities, properties, and uses; avoid magical global inventory access.
- **Crafting:** recipes depend on skills, tools, materials, and facilities.
- **Memory and relationships:** event-based memories influence opinions and relationships over time.
- **Health:** injuries, illness, treatment, nutrition, exposure, and recovery interact.
- **Ecology:** wildlife, plant growth, weather, seasons, and resource renewal influence planning.
- **Threats:** accidents, scarcity, environmental crises, hostile encounters, and social conflict leave lasting consequences.
- **Lore:** abandoned places, artifacts, journals, and environmental clues reveal coherent regional history.

## 8. Colony map and construction gate

The colony map uses a top-down, orthographic, tile-aligned presentation. Buildings occupy real cells. Interior floors, walls, doors, furniture, and survivors use the same world coordinates. The selected or active building is shown with its roof hidden so the player can see into it without turning the building into a transparent overlay or separate room diagram. Other structures remain part of the same map and can be inspected individually.

Before a headquarters is selected, the player is in scouting mode: explore terrain, inspect buildings, and choose a headquarters. Construction and blueprint placement are disabled. Once the survivors take possession, construction tools become available to plan additions, repairs, and new structures on the same grid, including expansions attached to existing buildings.

## 9. Controls and interface

- One-finger drag pans the camera.
- Pinch zoom changes camera scale.
- Tap selects terrain, buildings, objects, and survivors.
- Selection and inspection states must be clear.
- Touch targets must be finger-friendly.
- Core navigation should not depend on browser page scrolling.
- Desktop mouse and keyboard support may be added without compromising touch.

## 10. First playable acceptance criteria

A player can:
1. Generate a world and receive its seed.
2. Explore a procedural region and identify its biome.
3. Find several distinct abandoned buildings.
4. Inspect each building's generated details.
5. Compare their advantages and disadvantages.
6. Select a starting headquarters.
7. Watch all eight connected survivors travel there and take possession.
8. See the building in its actual generated condition.
9. Save and reload without losing world, headquarters, or survivor state.
10. Use the experience on an iPhone-sized touch screen without browser scrolling.

Full colony AI, complete construction economy, crafting chains, advanced combat, fully simulated factions, and a complete ecosystem are explicitly outside this first milestone.

### Room planning and construction implementation

- In colony planning mode, drag across the tile grid to draw a custom rectangular room footprint; there is no fixed-size placement box.
- A valid plan displays its footprint and timber/stone requirements in-world.
- Survivors can harvest trees for timber and rocks for stone, carry those materials to the planned room, and construction work begins only after the requirements are delivered.
- Interior fixtures are selectable in planning mode and can be dismantled; later construction work should expand this into a full object palette with placement, rotation, removal, and structural wall/door editing.

### Survivor sleep needs — first implementation

Sleep pressure accumulates over waking hours and recovers during sleep. Physical beds provide three staggered eight-hour shifts per in-game day, giving each bed a maximum scheduled capacity of three residents. Residents are assigned to a bed and shift; those beyond available capacity are shown as unassigned and continue accumulating sleep pressure. Sleep behavior uses the existing building-local pathfinding and animated door traversal. The colony-wide Needs dashboard exposes resident sleep state and facility capacity.

When a building is over capacity, the scheduled bed slots rotate among residents each in-game day. This shares limited sleep access over time instead of permanently assigning the available beds to the same few survivors.

### Camera controls

Touch camera zoom is performed with a two-finger pinch gesture. There are no dedicated zoom-in or zoom-out buttons; CENTER remains available to recenter the map.
