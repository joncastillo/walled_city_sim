// The notes at the top of the side panel on every page: where the work stands and what comes first.
// A note a visitor closed stays closed in that browser until its title or words change, so a new status shows again.
// The words are the project's own page text and may hold links. Change them together with the Kowloon card on joncastillo.dev.
export const NOTES = [
  { id: 'earned-token-shop', title: "Uncle Keung's Provision Shop",
    words: 'Your work on the reconstruction earns Contributor Tokens. <a class="link" href="/progress/shop.html">Visit the shop</a> to try on avatars, change your speech colour or choose a profile background.' },
  { id: 'news', title: 'News, 28 December 2026',
    words: 'An iPhone 14 Pro Max test reached Tung Tau Tsuen Road while tuning visual quality and performance. ' +
      'The desktop WebGPU build now shows temporary shapes while nearby geometry loads and sharpens textures as the full versions arrive. ' +
      '<a class="link" href="/development_log#developer-notes/2026-12-28">See the streaming screenshots and Unreal comparison</a>. ' +
      '<a class="link" href="/#help">Find a way to join in</a>.' },
  { id: 'status', title: 'Status, 29 December 2026',
    words: "We've moved beyond WebGL to WebGPU in the browser and Unreal Engine on desktop. " +
      'Both versions continuously stream updated streets, rooms and textures as you explore. ' +
      "We're testing and refining performance and visual quality across devices." },
  { id: 'priority', title: 'Current priority',
    words: "We want to bring the city closer to real life, even on a phone. That means getting the light, movement and sounds right, " +
      "from a shop sign swaying in the breeze to the clack of mahjong tiles. We're starting on Kwong Ming Street near Kwong Wing. " +
      "As we expand, we'll move the fictional shops to match historical street maps more closely." },
]
