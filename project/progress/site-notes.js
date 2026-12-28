// The notes at the top of the side panel on every page: where the work stands and what comes first.
// A note a visitor closed stays closed in that browser until its title or words change, so a new status shows again.
// The words are the project's own page text and may hold links. Change them together with the Kowloon card on joncastillo.dev.
export const NOTES = [
  { id: 'earned-token-shop', title: 'Redeem Contributor Tokens',
    words: 'As a token of appreciation for helping build Kowloon, you can redeem Contributor Tokens for new avatars, speech-bubble colours and profile backgrounds. <a class="link" href="/progress/contributions.html#avatars">Browse avatar selection</a>.' },
  { id: 'news', title: 'News, 28 December 2026',
    words: 'An iPhone 14 Pro Max test reached Tung Tau Tsuen Road while tuning visual quality and performance. ' +
      'The desktop WebGPU build now shows temporary shapes while nearby geometry loads and sharpens textures as the full versions arrive. ' +
      '<a class="link" href="/development_log#developer-notes/2026-12-28">See the streaming screenshots and Unreal comparison</a>. ' +
      '<a class="link" href="/progress/how-to-help.html">See how to help</a>.' },
  { id: 'status', title: 'Status, 29 December 2026',
    words: "We've moved beyond WebGL to WebGPU in the browser and Unreal Engine on desktop. " +
      'The game continuously streams updated streets, rooms and textures as you explore. ' +
      "We're testing and refining performance and visual quality across devices." },
  { id: 'priority', title: 'Current priority',
    words: "Our priority is to bring the city closer to real life. For now, we're focusing on a short stretch of Kwong Ming Street " +
      'around Kwong Wing. We compare details like worn shop signs and the light in the alleys with historical photographs. ' +
      "We've also added a few fictional shops to show what daily life might have looked like." },
]
