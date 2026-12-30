# Build every building by floor

## Before you start

A phone can run out of memory while loading a building. Build only the
floors the player needs. Use the same floor modules on desktop, where
the loader may choose to load the entire building.

## Steps

### Rules

1. Store the building position and floor heights in the plan. Let the
   loader request one floor by ID. Loading every floor and then hiding
   some of them still uses memory during startup.
2. Make each floor easy to load, unload and reload in any order. Assign
   each shared wall, slab and stair flight to one floor.
3. Use a simple exterior model for distant views. Match its outline,
   facade and roof to the detailed building.
4. Keep the plan, collision, floor heights and place names available
   even when the floor's visible model is unloaded.
5. Fetch models and textures when their floor loads. On removal, free
   geometry and textures only when no other floor uses them.
6. Let the shared loader decide when to load, fade and remove floors
   based on distance and height. Keep device settings in the loader.

For streets, yards and large shops, divide the area into sections and
apply the same rules to each section.

### Sizes

Use the host project's loader, building list, memory budget and size check.
Set the budget from real device measurements. Emulators can underestimate
memory use. Record the device, date and peak memory for each floor and
exterior during loading and play. Allow for temporary loading costs.
Split or simplify any floor that exceeds the budget.

### Before calling it done

Open direct links to the street, a middle floor and the roof. Check that
only nearby floors load at each start. Check memory on repeated trips to the roof and back.
Compare the same views with every floor loaded and with the shared loader active.
Run the project's size check for every listed building and starting point.
List the devices tested and mark any missing phone test as untested.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Loading | Show which floors load at each start. Check floors load before arrival and unload after departure. |
| Memory | Record peak memory and compare repeated trips. Flag growth or a failed size check. |
| Appearance | Compare nearby floors with the full build. Look for holes or doubled walls at the exterior. |
