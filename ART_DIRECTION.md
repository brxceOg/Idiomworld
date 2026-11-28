# AFTERMATH — Art Direction

## Visual identity

AFTERMATH uses an **illustrated, hand-painted top-down orthographic 2D** direction. The world should feel weathered, inhabited, and quietly expressive: a place with a past that is being reclaimed imperfectly.

Post-apocalyptic does not mean uniformly grey. Biomes need distinct palettes, vegetation, light, weather, and atmosphere. Ruins should show age and former purpose rather than becoming generic rubble.

## Core principles

- Readable silhouettes for terrain, buildings, props, resources, and characters at mobile scale.
- Distinct visual materials: wood, metal, concrete, glass, cloth, soil, and vegetation.
- Visible history through wear, repairs, abandoned belongings, old signage, and overgrowth.
- Controlled detail that does not overwhelm selection or movement.
- Consistent square-tile orthographic projection, depth ordering, and light direction.
- Natural variation without losing asset identity.
- Visual damage must correspond to underlying condition data.
- Structural wear is component-bound: cracks, chipped plaster, exposed substrate, and surface loss must be drawn only on the wall, roof, or floor that owns the damage. Damage density and severity increase with that component's condition loss; never scatter cracks over rooms, furniture, or unrelated surfaces.

## Top-down presentation

Use one documented square-tile logical grid and orthographic projection. Collision, placement, and pathfinding use world-grid coordinates; screen projection is a rendering concern. Render placed floors, furniture, utilities, and other non-structural objects beneath survivors so characters remain fully visible while walking over them. Render placed walls and doors above survivors to preserve solid structural boundaries. Depth sorting must remain consistent with building footprints, entrances, and walkable interiors.

Zoom should not distort proportions. Simplify detail at distant zoom levels while preserving recognizable silhouettes.

## Biomes and atmosphere

Biome identity comes from ground color, vegetation, tree forms, rocks, water, sky tint, weather, and ambient effects. Possible families include temperate woodland, dry scrubland, grassland, wetlands, cold forest, and arid terrain. The initial biome is randomly generated.

Rain, fog, snow, dust, and wind should add atmosphere without obscuring interaction cues.

## Buildings and ruins

Structures should communicate former use and subsequent deterioration. Visual damage may include roof holes, sagging sections, missing tiles, exposed framing, cracked or stained walls, rust, broken masonry, boarded or missing windows, blocked entrances, collapsed interior sections, overgrowth, debris, water damage, soot, and abandoned belongings.

Avoid generic damage overlays that contradict component data. If only one wall is damaged, do not make the entire building look uniformly ruined.

### Interior readability

Render rooms directly in the colony map. The selected/active structure uses a roof-hidden cutaway: opaque floors, solid walls, door openings, furniture, and visible survivors on the same tile grid. Do not use transparent building overlays or detached schematic interior screens.

Wall collision and pathfinding must use the same building-local coordinates as the rendered wall segments. Survivors cannot pass through solid wall runs. Door leaves pivot visibly open before a survivor crosses and swing closed after the survivor clears the threshold. Draw structural walls and animated door leaves above survivors in the cutaway view.

## Survivors

Survivors need distinct silhouettes, readable clothing and equipment, and enough variation to identify individuals at normal gameplay zoom. Use clothing, hair, carried items, color, and silhouette; do not rely on tiny facial details alone. Keep proportions, scale, animation pivots, and movement direction consistent.

## Interface

The interface should feel like a practical field-management tool:
- Strong hierarchy and readable labels.
- Clear selection outlines and contextual inspection panels.
- Distinct states for selected, available, unavailable, damaged, dangerous, and unknown.
- Finger-sized controls and spacing.
- Avoid tiny text and dense desktop-only toolbars.
- Prefer custom in-game panel scrolling where appropriate.
- Define a deliberate type system; system fonts should not become the final visual identity.
- Effects should communicate information, not decorate every element.

## Asset standards

- Prefer clean source assets over stretched or blurry enlarged artwork.
- Preserve aspect ratio and intended pixel density.
- Use transparency for isolated sprites where appropriate.
- Avoid halos, color fringes, matte backgrounds, edge bleed, and neighboring-frame pixels.
- Document sprite-sheet frame bounds and pivots.
- Shadows should ground objects without becoming opaque blobs.
- Document naming, dimensions, scale, and origin conventions.
- Do not use placeholder art as a permanent substitute for approved assets.

## Animation and performance

Animation should communicate walking, interaction, construction, repair, weather, and environmental state. Avoid excessive idle motion and effects that drain battery or distract.

Use detail levels appropriate to zoom, cache static content where useful, limit expensive effects, and maintain contrast across lighting and weather. Do not encode critical information by color alone. Respect reduced-motion preferences where practical.