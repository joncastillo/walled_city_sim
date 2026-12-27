// The notes at the top of the side panel on every page: where the work stands and what comes first.
// A note a visitor closed stays closed in that browser until its title or words change, so a new status shows again.
// The words are the project's own page text and may hold links. Change them together with the Kowloon card on joncastillo.dev.
export const NOTES = [
  { id: 'astra-building-help', title: 'Help build the Astra comparison',
    words: 'Claude Sonnet built Mei\'s building. Kwong Wing is reserved for GPT Astra, and Claude Fable built its own stretch of Tung Tau Tsuen Road. ' +
      'We\'re looking for volunteers with spare GPT Astra access and Blender to help build Kwong Wing. ' +
      'We\'ll use comparable references and the same review criteria to see where each model does well at Blender modelling. ' +
      '<a class="link" href="/progress/contributions.html#helper">See how to contribute</a>.' },
  { id: 'earned-token-shop', title: 'A new shop for Earned Tokens',
    words: 'As a token of appreciation for helping build Kowloon, you can now spend your Earned Tokens on new avatars, speech-bubble colours, and profile backgrounds. On <a class="link" href="/progress/contributions.html">Your contributions</a>, choose Use Earned Tokens beside Settings to see what is available.' },
  { id: 'news', title: 'News, 27 December 2026',
    words: 'We made progress getting the simulation to run on an iPhone. In a test on an iPhone 14 Pro Max, we walked Tung Tau Tsuen Road while tuning the balance between visual detail and performance. We\'re still looking for contributors, especially those who can lend spare GPT Astra or Claude Fable tokens. <a class="link" href="/progress/how-to-help.html">See how to help</a>.' },
  { id: 'status', title: 'Status, 26 December 2026',
    words: '<ul class="list-disc space-y-2 pl-5">' +
      '<li>Agents furnished Mei\'s apartment building from the ground floor to the rooftop, including the first-floor <a class="link" href="/?area=lane&amp;start=acupuncture">Acupuncture Clinic</a> and the hanging washing on the roof.</li>' +
      '<li>Work continues on the shops and alleys of Kwong Ming Street and on Tung Tau Tsuen Road, including its nine shop tenements, double-decker bus, red taxi and bus stop queue.</li>' +
      '<li>Contributors can help refine the city by lending their spare AI tokens.</li>' +
      '</ul>' },
  { id: 'priority', title: 'Current priority',
    words: '<ul class="list-disc space-y-2 pl-5">' +
      '<li>Getting the simulation to run on iPhone with the right balance of visual quality and performance.</li>' +
      '<li>Testing Unreal Engine and WebGPU while keeping the engine separate from the data it streams.</li>' +
      '</ul>' },
]
