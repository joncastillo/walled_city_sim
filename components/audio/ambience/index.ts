import * as T from 'three'
import { listener } from '../../../engine/voice'

const files = import.meta.glob<string>('./*.mp3', { query: '?url', import: 'default', eager: true })
const fans: T.Vector3Tuple[] = [[4.23, .8, 2.21], [4.6, .45, -3.12]]
const meter = new T.Vector3(-.728, 1.7, -3.396)

export function ambience() {
  const button = document.querySelector<HTMLButtonElement>('#sound')!
  // Off until asked for: the generated sounds are placeholders.
  let muted = true
  let mix: ReturnType<typeof build> | undefined
  const sounds = new Map<string, AudioBuffer>()

  function build(audio: AudioContext) {
    const master = audio.createGain()
    master.connect(audio.destination)
    function channel(name: string, loop: boolean) {
      const filter = audio.createBiquadFilter(), gain = audio.createGain()
      filter.type = 'lowpass'
      filter.frequency.value = 16000
      gain.gain.value = 0
      filter.connect(gain).connect(master)
      void fetch(files['./' + name + '.mp3']).then(r => r.arrayBuffer()).then(data => audio.decodeAudioData(data)).then(buffer => {
        sounds.set(name, buffer)
        if (!loop) return
        const source = new AudioBufferSourceNode(audio, { buffer, loop: true })
        source.connect(filter)
        source.start()
      })
      return { filter, gain }
    }
    function once(name: string, level: number) {
      const buffer = sounds.get(name)
      if (!buffer || level < .01) return
      const source = new AudioBufferSourceNode(audio, { buffer }), gain = audio.createGain()
      gain.gain.value = level
      source.connect(gain).connect(master)
      source.start()
    }
    for (const name of ['zap-1', 'zap-2', 'thunder']) channel(name, false)
    return { audio, master, once, rain: channel('rain', true), alley: channel('alley', true), fan: channel('fan', true) }
  }

  // Browsers allow sound only after a tap or key press.
  function start() {
    mix ??= build(listener())
  }
  addEventListener('pointerdown', start, { once: true })
  addEventListener('keydown', start, { once: true })
  button.onclick = () => {
    start()
    muted = !muted
    button.textContent = muted ? 'Sound off' : 'Sound on'
  }

  let flashing = false, zaps = 0
  const to = (param: AudioParam, value: number, audio: AudioContext) => param.setTargetAtTime(value, audio.currentTime, .25)
  return {
    zap(pos: T.Vector3) {
      mix?.once(zaps++ % 2 ? 'zap-2' : 'zap-1', .9 / (1 + meter.distanceToSquared(pos) / 6))
    },
    update(pos: T.Vector3, rain: number, lightning: number) {
      const flash = lightning > .05
      const struck = flash && !flashing
      flashing = flash
      if (!mix) return
      const { audio } = mix
      to(mix.master.gain, muted || document.hidden ? 0 : 1, audio)
      // Under the buildings the rain reaches the ear dulled.
      const open = pos.y > 14 || pos.z < -24 || (pos.x > 9 && pos.z > 5.1)
      to(mix.rain.gain.gain, Math.min(1, rain * 1.6) * (open ? .75 : .3), audio)
      to(mix.rain.filter.frequency, open ? 14000 : 1300, audio)
      to(mix.alley.gain.gain, open ? .12 : .38, audio)
      const near = Math.min(...fans.map(([x, y, z]) => (pos.x - x) ** 2 + (pos.y - y) ** 2 + (pos.z - z) ** 2))
      to(mix.fan.gain.gain, .45 / (1 + near * 1.4), audio)
      if (struck) setTimeout(() => mix!.once('thunder', open ? .9 : .5), 900)
    },
  }
}
