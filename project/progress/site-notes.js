// The notes at the top of the side panel on every page: where the work stands and what comes first.
// A note a visitor closed stays closed in that browser until its title or words change, so a new status shows again.
// The words are the project's own page text and may hold links. Change them together with the Kowloon card on joncastillo.dev.
export const NOTES = [
  { id: 'earned-token-shop', title: "Uncle Keung's Provision Shop",
    words: 'Share AI tokens and earn Kowloon Credits. <a class="link" href="/progress/shop.html">Visit the shop</a> to try on avatars, change the speech colour or choose a profile background.' },
  { id: 'news', title: 'News, 30 December 2026',
    words: "We're focusing on fixing bugs and performance issues we found after moving the browser build to WebGPU and the desktop app to Unreal Engine. " +
      'Mei reached Tung Tau Tsuen Road in a performance test on an iPhone 14 Pro Max. ' +
      'In desktop browsers, the WebGPU build now shows blocks while nearby buildings load. Textures sharpen as more detail arrives. ' +
      '<a class="link" href="/development_log#developer-notes/2026-12-28">See the streaming screenshots and Unreal comparison</a>. ' +
      '<a class="link" href="/#help">Find a way to join in</a>.' },
  { id: 'status', title: 'Status, 29 December 2026',
    words: "The browser build has moved from WebGL to WebGPU. The desktop app runs on Unreal Engine. " +
      'Both versions load nearby streets, rooms and textures as Mei moves through the city. ' +
      "We're testing performance and image quality across devices." },
  { id: 'priority', title: 'Current priority',
    words: "Our immediate priority is to fix bugs and improve performance in the WebGPU and Unreal builds. " +
      "We want to bring the city closer to real life, even on a phone. That means getting the light, movement and sounds right, " +
      "from a shop sign swaying in the breeze to the clack of mahjong tiles. We're starting on Kwong Ming Street near Kwong Wing. " +
      "As we expand, we'll move the fictional shops to match historical street maps more closely." },
]
