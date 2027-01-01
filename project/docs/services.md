# Wiring, water and drains

How a lamp, a television or a tap gets its supply, and what stops when something is switched off.
The records are in the [scene database](scene-database.md#services-power-water-and-drains). The drawings are in
`project/world/kowloon/ground/city/`.

[A film of one building cut open](Building_The_Walled_City/media/cutaway.mp4) follows these lines. Its rooms, switches and
pump are examples.

## Power

```text
street supply
  main cable along the lane
    building cable
      main fuse
        home meter                 one for each home or shop
          fuse box                 in the home
            light switch
              lamp
            wall socket            has its own switch
              television, fridge, fan, radio
        stairs meter               shared by the building
          fuse box
            switch below  \
            switch above  /  stair lamp
            water pump
```

- Switching off the meter stops the whole home and nothing next door.
- The main fuse stops the building.
- Either stair switch changes the lamp, whatever the other one is doing.
- Every floor has a meter for each home. Storeys with no ground floor of their own have their meters next door.

## Water

```text
private supply
  lane main and its stop valve     lanes follow one another, so these valves are in series
    building stop valve
      water pipe up the wall
        pump                       needs power from the stairs meter
          roof tank                keeps a store of water
            tank valve
              floor valve          every floor
                unit valve
                  wet branch and fixture
```

- Closing any valve stops everything after it.
- With no power the pump stops. The taps carry on until the tank is empty.
- Where the drawing has no tank, an unlocated delivery records the missing link.
  It gives no assurance about pressure or storage.
- The public standpipe and food factory hoses are separate from this network.

## Drains

Drains depend on what is below them.

```text
sewer
  sewage pipe at the ground
    first floor length             the first floor toilet joins here
      second floor length          the second floor toilet joins here
        and so on, up to an open vent above the roof
unlocated rain outfall
  lane drain or surface runoff
    rain pipe
      roof gutter
```

A blockage stops the toilets above it. The ones below still work. Rain and sewage have separate
endpoints in this model. The historical outfalls remain uncertain.

## Gas and television

```text
gas bottle > valve > stove
broadcast > roof aerial > lead down the wall to a window
```

## See the real tree

Names come from the scene database.

    python tools/workflow/service_links.py tree lane-20261220/meis-building/family-home/meter
    python tools/workflow/service_links.py cuts lane-20261220/meis-building/family-home/5f-main/tv
    python tools/workflow/service_links.py off building/lung-chun-108/pipes/water-1/valve

`tree` lists everything after a part. `cuts` lists every switch and valve before it. `off` counts what stops.

## Add something

1. Place the lamp, tap or appliance and give it an ID.
2. Give it a switch or socket, or a valve. Join that to the home's fuse box or stop valve.
3. Mark what nobody has drawn yet as `estimated`.
4. Rebuild with `python project/tools/city/connections.py --publish`. It stops if a lamp or appliance has no switch or meter.

## What is known and what is estimated

Photographs and film show the lane cables and pipes, meter boards, pumps, roof tanks and aerials. Their exact routes
are estimates. The switches, sockets, stop valves and stairs meters are estimates too, and most are not drawn yet.
The game does not read these records yet, so a switch in the game does not work by them.
