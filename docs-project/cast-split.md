# Splitting the shared cast

Status 2026-12-25: planning only. The game still uses one shared set of people (components/characters/people).

## Problem

The people loader keeps one set of named people. A name such as barber, clerk or boy always gets the same face,
wherever it is used. So Fable-zone characters and street characters share faces.

## Where the names are used

- Fable zone: 14 files under ground/tung-tau-tsuen/fable-zone/objects/ use cast names. Only Fable may make their faces.
- Non-Fable street and shops: about 40 other files (north-block, shops, studies, interiors, load-zones, Mei's building).

## Plan

1. Fable set: Fable makes its own faces in a separate file. Until then the Fable zone keeps the current shared files.
2. Street set: one unique face per character, plus body and outfit variations. Made by Sonnet through the TX2 queue.
3. Loader: the people loader takes a cast name for each place. Two sets are loaded only when both are used, so phones do
   not load the same files twice.
4. Check: no Fable-zone character uses a street face. Checked by reading the name lists above, then by a render.

## Rules

- Phone memory: do not load a second full copy of the cast on phones.
- Fable zone files: Sonnet does not edit them.
