let context: AudioContext | undefined
let playing: AudioBufferSourceNode | undefined
const loaded = new Map<string, Promise<AudioBuffer>>()

// Call once from a tap or key press, which browsers require before any sound.
export function wake() {
  context ??= new AudioContext()
  void context.resume()
}
export function listener() {
  wake()
  return context!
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
export function speak(sound: AudioBuffer) {
  silence()
  playing = new AudioBufferSourceNode(context!, { buffer: sound })
  playing.connect(context!.destination)
  const start = context!.currentTime + .03
  playing.start(start)
  return () => context!.currentTime - start - (context!.outputLatency || context!.baseLatency || 0)
}
