export const tongues = ['yue', 'en', 'tl', 'hi', 'de', 'fr', 'es'] as const
export type Tongue = typeof tongues[number]
export type Words = Record<Tongue, string>
export const choice = document.querySelector<HTMLSelectElement>('#tongue')!
export const captions = document.querySelector<HTMLSelectElement>('#subtitles')!

// The language most spoken where the visitor is. The time zone says where the device is now.
// The browser's own languages say where it was set up, for a visitor who is away from home.
const zones:Record<string,Tongue> = { 'Asia/Kolkata':'hi', 'Asia/Calcutta':'hi', 'Asia/Manila':'tl', 'Asia/Hong_Kong':'yue', 'Asia/Macau':'yue' }
const countries:Record<string,Tongue> = { IN:'hi', PH:'tl', HK:'yue', MO:'yue' }
function regional():Tongue {
  const country = (tag:string) => tag.split('-').find(part => /^[A-Z]{2}$/.test(part)) ?? ''
  const guesses = [zones[Intl.DateTimeFormat().resolvedOptions().timeZone], ...navigator.languages.map(tag => countries[country(tag)])]
  return guesses.find(Boolean) ?? 'en'
}

// A choice made in the menu is kept. Until a visitor makes one, the game starts in their region's language.
// The capture and measuring tools drive the browser themselves. They keep English and get no bubble.
const own = localStorage.getItem('tongue') ?? (navigator.webdriver ? 'en' : null)
choice.value = own ?? regional()
if (!choice.value) choice.value = 'en'
choice.addEventListener('change', () => localStorage.setItem('tongue',choice.value))

// Tells the visitor which language their region chose, in a bubble under the title.
// The loading screen covers the title, so the bubble waits for that screen to go.
export function announce() {
  if (own) return
  const note = document.querySelector<HTMLElement>('#language-note')!, loading = document.querySelector<HTMLElement>('#startup')!
  note.textContent = choice.selectedOptions[0].text.replace(' voices','') + ' selected'
  new MutationObserver((_, watch) => {
    if (!loading.hidden) return
    watch.disconnect()
    note.hidden = false
    // The style sheet fades it in and out over the same 10 seconds.
    setTimeout(() => { note.hidden = true }, 10000)
  }).observe(loading, { attributes:true })
}
captions.value = localStorage.getItem('subtitles') === 'on' ? 'on' : 'off'

export function language(): Tongue {
  return tongues.find(code => code === choice.value) ?? 'en'
}

export function subtitles(line:Words) {
  return language() === 'yue' ? line.yue + '\n' + line.en : line[language()]
}

function visibility() {
  document.documentElement.classList.toggle('no-subtitles',captions.value === 'off')
}
visibility()
captions.onchange = () => {
  localStorage.setItem('subtitles',captions.value)
  visibility()
  captions.blur()
}
