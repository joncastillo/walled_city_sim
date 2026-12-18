let context: AudioContext | undefined
let playing: AudioBufferSourceNode | undefined
const loaded = new Map<string, Promise<AudioBuffer>>()

// Call once from a tap or key press, which browsers require before any sound.
export function wake() {
  context ??= new AudioContext()
  void context.resume()
}
export function fetchVoice(url: string) {
  wake()
  let sound = loaded.get(url)
  if (!sound) loaded.set(url, sound = fetch(url).then(r => r.arrayBuffer()).then(data => context!.decodeAudioData(data)))
  return sound
}
export function silence() {
  playing?.stop()
  playing = undefined
}
// Play a recording and return a clock of the seconds heard so far.
export function speak(sound: AudioBuffer, effect?: 'thought' | 'radio') {
  silence()
  playing = new AudioBufferSourceNode(context!, { buffer: sound })
  if (effect === 'radio') {
    const filter = new BiquadFilterNode(context!, { type: 'bandpass', frequency: 1450, Q: .7 })
    playing.connect(filter).connect(context!.destination)
  } else playing.connect(context!.destination)
  if (effect) {
    const echo = new DelayNode(context!, { delayTime: .115 })
    const soft = new GainNode(context!, { gain: .14 })
    playing.connect(echo).connect(soft).connect(context!.destination)
  }
  const start = context!.currentTime + .03
  playing.start(start)
  return () => context!.currentTime - start - (context!.outputLatency || context!.baseLatency || 0)
}
