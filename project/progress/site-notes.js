// The notes at the top of the side panel on every page: where the work stands and what comes first.
// A note a visitor closed stays closed in that browser until its title or words change, so a new status shows again.
// The words are the project's own page text and may hold links. Change them together with the Kowloon card on joncastillo.dev.
export const NOTES = [
  { id: 'astra-building-help', title: 'Help build the Astra comparison',
    words: 'Claude Sonnet built Mei\'s building. Kwong Wing is reserved for GPT Astra. ' +
      'Only parts of Kwong Wing are rendered so far. Many doors remain closed while draft objects inside are prepared for rendering. ' +
      'Volunteers with spare GPT Astra tokens can help finish the interiors. ' +
      'Both models use comparable references and the same review criteria for their Blender work. ' +
      '<a class="link" href="/progress/contributions.html#helper">See how to contribute</a>.' },
  { id: 'earned-token-shop', title: 'Redeem Contributor Tokens',
    words: 'As a token of appreciation for helping build Kowloon, you can redeem Contributor Tokens for new avatars, speech-bubble colours and profile backgrounds. <a class="link" href="/progress/contributions.html#avatars">Browse avatar selection</a>.' },
  { id: 'news', title: 'News, 28 December 2026',
    words: 'An iPhone 14 Pro Max test reached Tung Tau Tsuen Road while tuning visual quality and performance. ' +
      'The desktop WebGPU build now shows temporary shapes while nearby geometry loads and sharpens textures as the full versions arrive. ' +
      '<a class="link" href="/development_log#developer-notes/2026-12-28">See the streaming screenshots and Unreal comparison</a>. ' +
      'Contributors are still welcome, especially those with spare GPT Astra or Claude Fable tokens. ' +
      '<a class="link" href="/progress/how-to-help.html">See how to help</a>.' },
  { id: 'status', title: 'Status, 28 December 2026',
    words: 'The project is transitioning from WebGL to WebGPU and Unreal Engine to improve performance. ' +
      'Current tests evaluate how to stream scene data that changes frequently and refresh cached areas when an update is available.' },
  { id: 'priority', title: 'Current priority',
    words: 'Improve the player experience in WebGPU and Unreal Engine. The focus is shorter waits, steadier frame rates, ' +
      'and fewer visible changes as streets and rooms load during a walk.' },
]
