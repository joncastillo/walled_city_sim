// The quiz's hosts: things from the street with a face. Each is a small drawing whose eyes, brows and mouth change with
// its mood. To add one, draw a body and say where the face goes.
export type Mood = 'waiting' | 'asking' | 'happy' | 'shocked' | 'smug'
type Host = { name: string, body: string, face: [x: number, y: number, size: number], right: string[], wrong: string[] }

export const hosts: Host[] = [
  { name: 'Molly Molar', face: [50, 44, 1],
    body: '<path d="M22 30Q18 10 36 14Q50 20 64 14Q82 10 78 32Q80 52 72 66' +
      'Q70 92 62 90Q56 88 54 72Q50 66 46 72Q44 88 38 90Q30 92 28 66Q20 52 22 30Z" ' +
      'fill="#f6f0de" stroke="#b9ae93" stroke-width="2.5"/>' +
      '<path d="M29 26Q31 19 38 20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
    right: ['Sparkling!', 'No cavities in that brain!', 'Rinse and gloat.'], wrong: ['That one has to come out.',
    'Ooh. That hurt my root.', 'Have you been flossing?'] },
  { name: 'Bob the Fish Ball', face: [50, 47, 1.05],
    body: '<path d="M50 4V98" stroke="#c79a5b" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="50" cy="50" r="33" fill="#f0c987" stroke="#b57f3a" stroke-width="2.5"/>' +
      '<path d="M22 62Q36 78 52 75Q72 78 79 60Q80 82 50 83Q24 83 22 62Z" fill="#a8461f"/>' +
      '<circle cx="34" cy="28" r="3" fill="#d9a55c"/><circle cx="68" cy="30" r="2.4" fill="#d9a55c"/>',
    right: ['Hot stuff!', 'You are on a roll. I am on a stick.', 'Extra sauce for you!'], wrong: ['I would facepalm, but look at me.',
    'You dropped the ball. Rude.', 'That was a bit fishy.'] },
  { name: 'Auntie Kettle', face: [48, 58, .95],
    body: '<path d="M26 34Q48 -2 70 34" fill="none" stroke="#2b2f33" stroke-width="5"/>' +
      '<path d="M74 58Q88 54 92 38L98 41Q96 68 76 74Z" fill="#8e989d"/>' +
      '<path d="M20 90Q12 38 48 34Q84 38 76 90Z" fill="#aab4b8" stroke="#6d777c" stroke-width="2.5"/>' +
      '<circle cx="48" cy="31" r="5" fill="#c8322b"/>' +
      '<g class="steam" fill="none" stroke="#fff9" stroke-width="3" stroke-linecap="round"><path d="M95 32q-5-6 0-12t0-12"/>' +
      '<path d="M87 32q-5-5 0-10t0-9"/></g>',
    right: ['Now we are boiling!', 'Clever. Have some tea.', 'Whistle worthy!'], wrong: ['You have let me go cold.',
    'I am steaming. Look at me.', 'Oh dear. Sit down, have tea.'] },
  { name: 'Professor Ratty', face: [50, 52, .95],
    body: '<circle cx="22" cy="28" r="15" fill="#8b7f78"/><circle cx="22" cy="28" r="8" fill="#e0a39c"/>' +
      '<circle cx="78" cy="28" r="15" fill="#8b7f78"/><circle cx="78" cy="28" r="8" fill="#e0a39c"/>' +
      '<path d="M50 20Q84 24 80 60Q74 90 50 92Q26 90 20 60Q16 24 50 20Z" fill="#a1958d" stroke="#6b615b" stroke-width="2.5"/>' +
      '<path d="M30 16L50 8L70 16L50 24Z" fill="#23262a"/><path d="M68 16V28" stroke="#ffcf93" stroke-width="2"/>' +
      '<path d="M8 62L28 65M8 74L28 71M92 62L72 65M92 74L72 71" stroke="#ddd" stroke-width="1.5"/>',
    right: ['Squeak-tacular!', 'Full marks, half a biscuit.', 'You have done alley-gebra.'], wrong: ['I have met smarter cheese.',
    'See me after class.', 'Back to the drain with you.'] },
]

// Brows: how far up and how much they slant. Eyes: how open, and how large the pupil. Mouth: a path round 0, 0.
const looks: Record<Mood, { brow: number, slant: number, open: number, pupil: number, mouth: string }> = {
  waiting: { brow: 0, slant: 0, open: 1, pupil: 3.4, mouth: '<path d="M-7 0Q0 4 7 0" class="line"/>' },
  asking: { brow: -3, slant: 9, open: 1.05, pupil: 3.6, mouth: '<ellipse cy="1" rx="6" ry="4.5" fill="#4a1512"/>' },
  happy: { brow: -5, slant: -8, open: 1.1, pupil: 4.4,
    mouth: '<path d="M-13 -3H13Q11 13 0 13T-13 -3Z" fill="#4a1512"/><path d="M-6 9Q0 4 6 9Q3 13 0 13T-6 9Z" fill="#e0675a"/>' +
      '<path d="M-11 -3H11V0H-11Z" fill="#fff"/>' },
  shocked: { brow: -9, slant: -14, open: 1.45, pupil: 1.8, mouth: '<ellipse cy="5" rx="6.5" ry="9" fill="#4a1512"/>' },
  smug: { brow: 3, slant: 14, open: .5, pupil: 3.2, mouth: '<path d="M-8 3Q2 6 11 -4" class="line"/>' },
}

export function drawHost({ body, face: [x, y, size], name }: Host) {
  const picture = document.createElement('div')
  picture.className = 'host'
  picture.setAttribute('role', 'img')
  picture.setAttribute('aria-label', name)
  return {
    picture,
    mood(now: Mood) {
      const { brow, slant, open, pupil, mouth } = looks[now]
      const eye = (side: number) => `<g transform="translate(${side * 11} -6)"><g transform="scale(1 ${open})"><g class="lid">` +
      `<circle r="8" fill="#fff" stroke="#222" stroke-width="1.5"/>` +
        `<circle class="pupil" r="${pupil}" fill="#161616"/></g></g>` +
        `<path d="M-7 0H7" class="line" transform="translate(0 ${brow - 12}) rotate(${side * slant})"/></g>`
      picture.className = 'host ' + now
      picture.innerHTML = `<svg viewBox="0 0 100 100">${body}<g transform="translate(${x} ${y}) scale(${size})">${eye(-1)}${eye(1)}` +
        `<g transform="translate(0 11)"><g class="mouth">${mouth}</g></g></g></svg>`
    },
  }
}
