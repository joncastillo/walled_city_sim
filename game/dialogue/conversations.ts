import type { Line, Scene, Voice } from './index'

type Script = {with:string, name:string, lines:Omit<Line,'voice'>[]}

// A proximity greeting followed by the exchange triggered by a click or T.
export function conversations(scripts: Script[], sounds: Record<string,string>, timing: unknown): Scene[] {
  const times = timing as Record<string, Omit<Voice,'url'>>
  return scripts.map(script => {
    const lines = script.lines.map((line,i) => {
      function take(language: string) {
        const key = `${script.with}-${i}-${language}`
        const url = sounds[`./voices/${key}.mp3`]
        if (!url || !times[key]?.cues.length) throw Error('Missing dialogue take or timing for ' + key)
        return {url,...times[key]}
      }
      return {...line, voice:{en:take('en'),yue:take('yue'),tl:take('tl')}}
    })
    return {...script, greeting:lines.slice(0,1), lines:lines.slice(1)}
  })
}
