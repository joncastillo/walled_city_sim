import type { Cue } from './mouth'

type Pose = Partial<Record<'smile' | 'brows' | 'knit' | 'worry' | 'cheeks' | 'frown', number>>

// Direct the performance once per line. Keep speech shapes free to form words.
function poseFor(direction: string): Pose {
  if (/teasing|amused/.test(direction)) return { smile: .64, cheeks: .46, brows: .22 }
  if (/warm|reassuring|helpful/.test(direction)) return { smile: .47, cheeks: .32, brows: .13 }
  if (/urgent|firm|complaining|frustrated/.test(direction)) return { knit: .54, cheeks: .18, frown: .19 }
  if (/startled|terrified|shaken/.test(direction)) return { brows: .62, worry: .23, frown: .16 }
  if (/somber|uneasy|concern|uncertain|caution/.test(direction)) return { worry: .58, knit: .23, frown: .32 }
  if (/wistful|nostalgic/.test(direction)) return { smile: .19, worry: .38 }
  if (/curious|asking/.test(direction)) return { brows: .42, smile: .12 }
  return { brows: .09 }
}

export function performanceFor(direction: string, cues: Cue[]) {
  const pose = poseFor(direction)
  // Lift the brows just before strong vowels. Leave space between accents.
  const beats: number[] = []
  for (const [at, sound, strength] of cues) {
    if (strength >= .68 && /^(aa|e|i|o|u)$/.test(sound) && at - (beats.at(-1) ?? -1) > .58)
      beats.push(at - .07)
  }
  const end = cues.at(-1)?.[0] ?? 0
  return (time: number, out: Record<string, number>) => {
    const weight = Math.max(0, Math.min(1, (time + .08) / .18, (end + .3 - time) / .35))
    const beat = beats.find(at => Math.abs(time - at) < .2)
    const accent = beat === undefined ? 0 : (1 - ((time - beat) / .2) ** 2) ** 2
    const lips = weight * (1 - .92 * (out.pp ?? 0))
    out.smile = (pose.smile ?? 0) * lips
    out.frown = (pose.frown ?? 0) * lips
    out.knit = (pose.knit ?? 0) * weight
    out.worry = (pose.worry ?? 0) * weight
    out.brows = ((pose.brows ?? 0) + .21 * accent) * weight
    out.cheeks = ((pose.cheeks ?? 0) + .09 * accent) * weight
  }
}
