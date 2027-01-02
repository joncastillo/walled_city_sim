// Records the microphone for a page. It knows nothing about what is said.
//   const recorder = voiceRecorder({ longest: 300, onlevel, onfinish })
//   await recorder.start()    asks for the microphone, and throws when it is refused
//   recorder.stop()           onfinish gets the recording as a Blob
//   recorder.cancel()         throws the recording away
// onlevel(loudness from 0 to 1, seconds so far) runs while it records.
const KINDS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']

export function voiceRecorder({ longest, onlevel, onfinish }) {
  let active
  async function start() {
    if (active) return
    const run = active = { pieces: [] }
    try {
      run.microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      if (active !== run) return close(run)     // cancelled while the browser was asking
      const type = KINDS.find(kind => MediaRecorder.isTypeSupported(kind))
      run.media = new MediaRecorder(run.microphone, { ...type && { mimeType: type }, audioBitsPerSecond: 48000 })
      run.sound = new AudioContext()
    } catch (error) {
      close(run)
      if (active === run) active = null
      throw error
    }
    const meter = run.sound.createAnalyser(), levels = new Uint8Array(meter.fftSize = 512)
    run.sound.createMediaStreamSource(run.microphone).connect(meter)
    run.media.ondataavailable = event => { if (event.data.size) run.pieces.push(event.data) }
    run.media.onstop = () => {
      close(run)
      if (active !== run) return
      active = null
      onfinish(new Blob(run.pieces, { type: run.media.mimeType }))
    }
    // Small pieces, so that a phone that stops early still keeps what was said.
    run.media.start(1000)
    const from = performance.now()
    run.timer = setInterval(() => {
      const seconds = (performance.now() - from) / 1000
      meter.getByteTimeDomainData(levels)
      onlevel(Math.min(1, Math.max(...levels.map(n => Math.abs(n - 128))) / 64), seconds)
      if (seconds >= longest) stop()
    }, 80)
  }
  function stop() {
    if (active?.media?.state === 'recording') active.media.stop()
  }
  function cancel() {
    const run = active
    active = null
    if (run?.media?.state === 'recording') run.media.stop()
    else if (run) close(run)
  }
  function close(run) {
    clearInterval(run.timer)
    run.microphone?.getTracks().forEach(track => track.stop())
    if (run.sound && run.sound.state !== 'closed') void run.sound.close()
  }
  return { start, stop, cancel }
}
