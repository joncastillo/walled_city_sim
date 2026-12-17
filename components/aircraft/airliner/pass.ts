import * as T from 'three'
import { airliner } from './index'

function engineSound() {
  const audio = new AudioContext()
  const gain = audio.createGain()
  gain.gain.value = 0
  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() - 0.5
  const rumble = audio.createBufferSource()
  rumble.buffer = noise
  rumble.loop = true
  rumble.connect(filter).connect(gain)
  rumble.start()
  const pan = audio.createStereoPanner()
  gain.connect(pan).connect(audio.destination)
  return (x: number) => {
    const t = audio.currentTime
    const near = 1 / (1 + (x / 94) ** 2)
    filter.frequency.setTargetAtTime(270 + near * 1460, t, 0.07)
    gain.gain.setTargetAtTime(0.73 * near, t, 0.06)
    pan.pan.setTargetAtTime(Math.tanh(x / 96), t, 0.06)
  }
}

export function flyover(scene: T.Group) {
  const jet = airliner()
  scene.add(jet)
  const button = document.createElement('button')
  button.className = 'flight'
  button.textContent = 'Replay flyover with sound'
  document.body.append(button)
  let elapsed = 0
  let sound: ReturnType<typeof engineSound> | undefined
  button.onclick = () => {
    elapsed = 0
    sound ??= engineSound()
  }
  function tick(dt: number) {
    elapsed = (elapsed + dt) % 23
    const x = (elapsed - 2.4) * 64
    jet.position.set(x, 51 - x * 0.045, -32 + x * 0.08)
    jet.rotation.set(0.09, -0.08, -0.025)
    jet.visible = Math.abs(x) < 210
    sound?.(x - 15)
  }
  return { button, tick, restart: () => { elapsed = 0 } }
}
