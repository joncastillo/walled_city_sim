// Seconds, mouth shape and strength. Shapes are morph names from people.py.
export type Cue = [at: number, shape: string, strength: number]

// Blend between the two cues around a moment, as lips move ahead of each sound.
export function mouthAt(cues: Cue[], time: number, out: Record<string, number>) {
  let next = cues.findIndex(cue => cue[0] > time)
  if (next < 0) next = cues.length
  const before = cues[next - 1], after = cues[next]
  const gap = before && after ? after[0] - before[0] : .12
  const span = Math.min(gap, .12)
  const start = after ? after[0] - span : Infinity
  const mix = after ? Math.min(1, Math.max(0, (time - start) / span)) : 0
  const ease = mix * mix * (3 - 2 * mix)
  if (before?.[1]) out[before[1]] = (out[before[1]] ?? 0) + before[2] * (1 - ease)
  if (after?.[1]) out[after[1]] = (out[after[1]] ?? 0) + after[2] * ease
}

// A head with only an open mouth shape still moves on every vowel.
export function openOnly(out: Record<string, number>) {
  out.aa = Math.max(out.aa ?? 0, .7 * (out.e ?? 0), .5 * (out.i ?? 0), .7 * (out.o ?? 0), .5 * (out.u ?? 0))
}

// Mouth shapes from the written words, for a line with no recording yet.
export function spoken(text: string): { cues: Cue[], seconds: number } {
  const cues: Cue[] = [[0, '', 0]]
  const shape: Record<string, string> = { a: 'aa', e: 'e', i: 'i', y: 'i', o: 'o', u: 'u', w: 'u', b: 'pp', m: 'pp', p: 'pp', f: 'ff', v: 'ff',
    t: 'dd', d: 'dd', l: 'nn', n: 'nn', r: 'o', s: 'ss', z: 'ss', k: 'kk', g: 'kk', c: 'kk', j: 'ch' }
  const open = ['aa', 'o', 'i', 'e']
  let t = .12, n = 0
  for (const letter of text.toLowerCase()) {
    if (/[㐀-鿿अ-ह]/.test(letter)) { cues.push([t, open[n++ % 4], .75], [t + .12, open[n % 4], .3]); t += .23 }
    else if (/[.,?!\u3002\uff0c\uff1f\uff01]/.test(letter)) { cues.push([t, '', 0]); t += .28 }
    else if (letter === ' ') t += .05
    else if (shape[letter]) { cues.push([t, shape[letter], /[aeiou]/.test(letter) ? .75 : .55]); t += .075 }
  }
  cues.push([t + .06, '', 0])
  return { cues, seconds: t + .2 }
}
