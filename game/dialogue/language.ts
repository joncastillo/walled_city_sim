export const tongues = ['yue', 'en', 'tl', 'hi', 'de', 'fr', 'es'] as const
export type Tongue = typeof tongues[number]
export type Words = Record<Tongue, string>
export const choice = document.querySelector<HTMLSelectElement>('#tongue')!
export const captions = document.querySelector<HTMLSelectElement>('#subtitles')!

choice.value = localStorage.getItem('tongue') ?? 'en'
if (!choice.value) choice.value = 'en'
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