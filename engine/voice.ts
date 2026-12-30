// Recorded voices and a few short made sounds, through one audio output. Only one voice plays at a time.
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
// Hold the channel while a line loads and while its lips follow the
// audio clock. Only its owner can stop it. A conversation keeps its
// turn between lines so another trigger cannot talk over the reply.
let owner: symbol | undefined
export function voiceTurn() {
  const id = Symbol()
  return {
    get blocked() { return owner !== undefined && owner !== id },
    take() {
      if (owner && owner !== id) return false
      owner = id
      return true
    },
    release() {
      if (owner !== id) return
      owner = undefined
      silence()
    },
  }
}
// Play a recording and return a clock of the seconds heard so far.
export function speak(sound: AudioBuffer, effect?: 'thought' | 'radio') {
  silence()
  playing = new AudioBufferSourceNode(context!, { buffer: sound })
  if (effect === 'radio') {
    const band = new BiquadFilterNode(context!, { type: 'bandpass', frequency: 860, Q: .65 })
    const curve = Float32Array.from({ length: 513 }, (_, i) => .55*Math.tanh((i-256)/68))
    const speaker = new WaveShaperNode(context!, { curve, oversample: '2x' })
    const cover = new BiquadFilterNode(context!, { type: 'lowpass', frequency: 1550 })
    playing.connect(band).connect(speaker).connect(cover).connect(context!.destination)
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

// A short, damped impact. Keep it separate from the current line of speech.
export function knock(pitch:number, delay=0) {
  if (!context || document.querySelector<HTMLSelectElement>('#tongue')?.value === 'off') return
  const start = context.currentTime + delay
  for (const ratio of [1, 1.62, 2.35]) {
    const tone = new OscillatorNode(context, {frequency:pitch*ratio})
    const envelope = new GainNode(context)
    envelope.gain.setValueAtTime(.073/ratio,start)
    envelope.gain.exponentialRampToValueAtTime(.0001,start+.34/ratio)
    tone.connect(envelope).connect(context.destination)
    tone.start(start)
    tone.stop(start+.36)
  }
}
export function whistle() {
  if (!context || document.querySelector<HTMLSelectElement>('#tongue')?.value === 'off') return
  const t = context.currentTime
  const sound = new OscillatorNode(context)
  const gain = new GainNode(context)
  gain.gain.setValueAtTime(0,t)
  for (const [delay, hz] of [[0,920],[.24,1240],[.5,920]]) {
    const at = t + delay
    sound.frequency.setValueAtTime(hz*.94,at)
    sound.frequency.linearRampToValueAtTime(hz,at+.06)
    gain.gain.linearRampToValueAtTime(.027,at+.045)
    gain.gain.linearRampToValueAtTime(0,at+.2)
  }
  sound.connect(gain).connect(context.destination)
  sound.start(t)
  sound.stop(t+.71)
}
