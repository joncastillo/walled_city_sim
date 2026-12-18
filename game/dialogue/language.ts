export type Tongue = 'yue' | 'en' | 'tl'
export type Words = Record<Tongue, string>
export const choice = document.querySelector<HTMLSelectElement>('#tongue')!
export const captions = document.querySelector<HTMLSelectElement>('#subtitles')!

choice.value = localStorage.getItem('tongue') ?? 'yue'
if (!choice.value) choice.value = 'yue'
captions.value = localStorage.getItem('subtitles') === 'on' ? 'on' : 'off'

export function language(): Tongue {
  return choice.value === 'yue' || choice.value === 'tl' ? choice.value : 'en'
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
