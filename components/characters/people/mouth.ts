export type Mouth = { open: number, wide: number, round: number }
const closed: Mouth = { open: 0, wide: 0, round: 0 }

// One mouth shape per syllable. Cantonese runs near five syllables a second.
const pace = .2
export const spokenLength = (text: string) => text.length * pace + .35

export function mouthAt(text: string, time: number): Mouth {
  const at = time / pace
  const letter = text[Math.floor(at) % text.length]
  if (time < 0 || /[\s.,!?\u3001\u3002\uff0c\uff01\uff1f]/.test(letter)) return closed
  const code = letter.codePointAt(0)!
  const strength = Math.sin(Math.PI * Math.min(1, (at % 1) * 1.12)) ** .7 * (.72 + (code % 5) * .08)
  const kind = code % 4
  return {
    open: strength * [.85, .62, .3, .5][kind],
    wide: strength * [.1, .15, .06, .8][kind],
    round: strength * [0, .25, .85, 0][kind],
  }
}
