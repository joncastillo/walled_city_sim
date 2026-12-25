# Build every building by floor

A phone closes the page when a scene needs too much memory. It gives no
error. A building that can only be built whole breaks the whole scene on
that phone, however far away it stands. Follow these rules for every new
building and for each change to an old one. Computers may still build all
floors at once.

## Rules

1. **One floor at a time.** A building says where it stands, how high each
   floor is and how to build one named floor. Never build all floors and
   take the unseen ones away: the memory was already used.
2. **Each floor stands alone.** It can be built, removed and built again in
   any order. Keep no state of another floor. Put shared walls, slabs and
   stair flights on one owner floor.
3. **A light shell for the distance.** Give the building a cheap outer shell
   with its outline, front and roof. It stands where the floors do not.
4. **Navigation without shapes.** Plans, collision, floor heights and place
   names work for floors that are not built.
5. **Load what the floor needs.** Fetch models and pictures with the floor
   that uses them, not for the whole building at the start.
6. **Give memory back.** Removing a floor frees its shapes and every picture
   that nothing else uses. Something shared stays.
7. **No phone code in a building.** The shared loader chooses floors by
   distance and height, fades them in and removes them. Use it. Do not add
   distances, device names or fades to a building.

The same rules hold for a street, a yard or a large shop: split it into
stretches in place of floors.

## Sizes

- Measure the memory of each floor and shell. Never type in a guess.
- Set the limit from readings on a real device. A simulator can show
  far less. Record the device, date and highest reading,
  while loading as well as during play.
- Leave part of the limit free. Loading needs more than the finished scene.
- A floor over the limit is split by room or made lighter. Do not raise the
  limit to let it through.

## Before calling it done

1. Start the game on the ground outside, on a middle floor and on the roof,
   by link. Only the near floors are built each time.
2. Climb to the top and come back. Floors arrive before she reaches them
   and leave after. Memory does not grow from one round to the next.
3. Compare matched pictures of the full build and the build by floor. The
   near floors look the same. The shell has no holes or doubled walls.
4. Run the host project's size check. It covers every listed building and
   every start, and fails on one that cannot be built by floor.
5. Report the devices tried. Without a phone, say it is untested there.

The host project names its loader, its list of places, its limit and its
check command in its own notes.
