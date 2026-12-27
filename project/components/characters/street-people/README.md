# Street people

For crowds of standing figures built from the shared cast. Faces repeat, so each figure gets its own height, build,
skin and hair tone, sometimes spectacles, a towel or a watch, creased and soiled clothes, and small idle movements.

    const body = person(who, { ...clothes, ...lookFor(who, seed) })
    body.model.scale.set(...buildFor(who, seed))
    accessorise(body, who, seed)   // while it stands straight
    // street clothes, then weather(body, seed), then pose it
    idle(body, 'stand', seed)      // 'walk', 'busy' (hands on something) or 'sit'

Idle movement runs while the figure is drawn and within 20 m. It is laid on the pose given, so call it last.
