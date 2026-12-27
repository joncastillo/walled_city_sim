// The kinds of bug a player can pick, each with a small moving picture of what it looks like.
// The server keeps one "bug" category, so the kind goes in front of the report's text.

const svg = (inner: string) => '<svg viewBox="0 0 96 56" aria-hidden="true">' + inner + '</svg>'
const floor = '<path class="line" d="M6 50H90"/>'
// A small person, standing on the floor at x = 0.
const person = '<circle cx="0" cy="22" r="5"/><path class="line" d="M0 27V39M0 30l-6 6M0 30l6 6M0 39l-5 11M0 39l5 11"/>'

export const bugKinds: [id: string, name: string, hint: string, picture: string][] = [
  ['flicker', 'Flickering', 'What flickers, and from which side you were looking',
    svg('<rect class="wall" x="18" y="6" width="60" height="44"/><rect class="k-flicker" x="30" y="15" width="36" height="26"/>')],
  ['collide', 'Walking through things', 'What Mei or another person went through, or could not get past',
    svg(floor + '<rect class="wall" x="52" y="8" width="10" height="42"/><g class="k-walk">' + person + '</g>')],
  ['narration', 'Wrong narration', 'What Mei said, and what is really there',
    svg('<path class="soft" d="M6 54V22l9 10h14l9-10v32z"/><circle cx="16" cy="41" r="2.5" class="dark"/><circle cx="28" cy="41" r="2.5" class="dark"/><path class="dark" d="M19 46h6l-3 3z"/>' +
      '<path class="bubble-shape" d="M40 6h48v28H58l-12 10 3-10h-9z"/><text class="said" x="64" y="25">dog</text><path class="k-strike" d="M50 21h28"/>')],
  ['sound', 'Wrong or annoying sound', 'Which sound, and whether it is wrong, too loud or keeps repeating',
    svg('<path class="soft" d="M18 22h10l14-12v36L28 34H18z"/><path class="line k-wave" d="M50 20q6 8 0 16"/><path class="line k-wave two" d="M60 14q11 14 0 28"/><path class="line k-wave three" d="M70 8q16 20 0 40"/>')],
  ['animation', 'Broken animation', 'Who or what moved wrongly, and what it did',
    svg(floor + '<g transform="translate(48 0)"><circle cx="0" cy="20" r="5"/><path class="line" d="M0 25V38M0 38l-6 12M0 38l6 12M0 28l-10 6"/><path class="line k-spin" d="M0 28l13 2"/></g>')],
  ['floating', 'Floating or misplaced', 'What is floating, sunk or in the wrong spot',
    svg(floor + '<ellipse class="shade" cx="48" cy="50" rx="14" ry="2.5"/><rect class="soft k-float" x="36" y="20" width="24" height="18"/>')],
  ['texture', 'Missing or blurry picture', 'What looks blank, smeared or the wrong colour',
    svg('<g class="k-swap"><rect class="pink" x="28" y="8" width="20" height="20"/><rect class="dark" x="48" y="8" width="20" height="20"/><rect class="dark" x="28" y="28" width="20" height="20"/><rect class="pink" x="48" y="28" width="20" height="20"/></g>')],
  ['light', 'Too dark or odd light', 'Where it is, and day or night',
    svg('<rect class="k-dim" x="14" y="6" width="68" height="44"/><path class="line" d="M48 6v8"/><circle class="k-lamp" cx="48" cy="21" r="7"/>')],
  ['stuck', 'Stuck', 'Where Mei got stuck, and how you got there',
    svg(floor + '<path class="line" d="M62 8v42M62 26H90"/><g class="k-jig">' + person + '</g>')],
  ['camera', 'Camera in the wall', 'Where the view went wrong',
    svg('<rect class="wall" x="54" y="4" width="14" height="48"/><g class="k-camera"><rect class="soft" x="14" y="20" width="22" height="16" rx="3"/><path class="soft" d="M36 24l10-5v18l-10-5z"/></g>')],
  ['slow', 'Slow or stuttering', 'Where it stutters, and your device',
    svg(floor + '<g class="k-steps">' + person + '</g>')],
  ['load', 'Will not load or crashes', 'What was on the screen, and your device and browser',
    svg('<circle class="line k-spinner" cx="48" cy="28" r="17" stroke-dasharray="70 40"/><text class="meant" x="48" y="34">!</text>')],
  ['words', 'Wrong words or voice', 'Which language or subtitle, and what is wrong with it',
    svg('<path class="bubble-shape" d="M14 8h68v30H40l-12 12 3-12H14z"/><text class="said k-fade" x="48" y="28">hello</text><text class="said k-fade two" x="48" y="28">?#@!</text>')],
  ['buttons', 'Button or menu fault', 'Which button, and what happened when you pressed it',
    svg('<rect class="soft" x="24" y="14" width="48" height="20" rx="6"/><path class="bubble-shape k-tap" d="M52 26l14 14-7 0 4 9-5 2-4-9-5 5z"/>')],
  ['other', 'Something else', 'What went wrong, and what you were doing',
    svg('<text class="meant k-float" x="48" y="38">?</text>')],
]

// Fills the dialog's bug group with one card for each kind.
export function bugCards(group: HTMLElement) {
  for (const [id, name, , picture] of bugKinds) {
    const card = document.createElement('label')
    card.innerHTML = '<input type="radio" name="kind" value="' + id + '"><span>' + picture + '<b></b></span>'
    card.querySelector('b')!.textContent = name
    group.append(card)
  }
}
