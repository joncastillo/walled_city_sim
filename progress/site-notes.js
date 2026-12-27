// The notes at the top of the side panel on every page: where the work stands and what comes first.
// A note a visitor closed stays closed in that browser until its title or words change, so a new status shows again.
// The words are the project's own page text and may hold links. Change them together with the Kowloon card on joncastillo.dev.
export const NOTES = [
  { id: 'news', title: 'News, 27 December 2026',
    words: 'We made progress getting the simulation to run on an iPhone. In a test on an iPhone 14 Pro Max, we walked Tung Tau Tsuen Road while tuning the balance between visual detail and performance. We\'re still looking for contributors, especially those who can lend spare GPT Astra or Claude Fable tokens. <a class="link" href="/progress/how-to-help.html">See how to help</a>.' },
  { id: 'status', title: 'Status, 26 December 2026',
    words: 'Agents have furnished Mei\'s apartment building from the ground floor up to the rooftop with its hanging washing, including the <a class="link" href="/?area=lane&amp;start=acupuncture">Acupuncture Clinic</a> on the first floor. They are also working on the shops and alleys of Kwong Ming Street and on Tung Tau Tsuen Road outside, with its nine shop tenements, double-decker bus, red taxi and bus stop queue. The city is continuously refined, and more people can now help build it by lending their spare AI tokens.' },
  { id: 'priority', title: 'Current priority',
    words: 'Improving the simulation\'s performance. The simulation slows down with its many objects, and it needs optimizations and shortcuts, without degrading visual quality, to run reasonably well. In parallel, agents continue refining those objects and aligning the scenes with our reference pictures.' },
]
