import * as T from 'three'
import { rainfall, rainLight } from '../../../components/weather/rain'
import { tier } from '../../../engine/quality'
import { alleyBMetres } from './plan'

// The Time, Weather and Intensity controls for the north block. The old lane has its own in apps/weather.ts.
// Without a choice the block shows its usual look: a clear day.
export function weather(scene: T.Scene, sky: T.HemisphereLight, sun: T.DirectionalLight, enclosure: (x: number, z: number) => number) {
  const low = tier === 'low'
  const select = document.querySelector<HTMLSelectElement>('#weather')
  const clock = document.querySelector<HTMLSelectElement>('#time')
  const amount = document.querySelector<HTMLInputElement>('#amount')
  const params = new URLSearchParams(location.search)
  if (select && !select.querySelector('[data-clear]')) {
    const clear = new Option('Clear', 'Clear')
    clear.dataset.clear = ''
    select.prepend(clear)
  }
  if (select) {
    const asked = params.get('weather')
    select.value = [...select.options].some(o => o.value === asked) ? asked! : 'Clear'
  }
  if (clock) clock.value = params.get('time') === 'night' ? 'night' : 'day'
  const remember = (key: string, value: string) => {
    const url = new URL(location.href)
    url.searchParams.set(key, value)
    history.replaceState(null, '', url)
  }
  if (clock) clock.onchange = () => remember('time', clock.value)
  if (select) select.onchange = () => remember('weather', select.value)

  // Rain over the road, and down the open slot above alley B, one strip to each few metres of the traced lane.
  const road = rainfall(scene, low ? 700 : 2600, { west: -26, east: 26, north: -14, south: -.4 })
  const lane: ReturnType<typeof rainfall>[] = []
  for (let k = 0; k < alleyBMetres.length - 1; k += 4) {
    const [ax, az] = alleyBMetres[k], [bx, bz] = alleyBMetres[Math.min(alleyBMetres.length - 1, k + 4)]
    const strip = new T.Group(), length = Math.hypot(bx - ax, bz - az)
    strip.position.set(ax, 0, az)
    strip.rotation.y = Math.atan2(bx - ax, bz - az)
    scene.add(strip)
    lane.push(rainfall(strip, Math.ceil(length * (low ? 3 : 9)), { west: -.65, east: .65, north: 0, south: length }, false, undefined, false))
  }
  // Road lamps for the night. They stay in the scene by day at no strength, so no shader is rebuilt at dusk.
  const lamps = [-38, -24, -12, 1, 14].map(x => {
    const lamp = new T.PointLight('#ffc27a', 0, 16, 1.4)
    lamp.position.set(x, 4.2, -3.4)
    scene.add(lamp)
    return lamp
  })

  // The white tubes over the pavement by the matched boards (photo-signs.ts), which flood the fronts after dark.
  const tubes = [-17.5, -10, -4.5].map(x => {
    const lamp = new T.PointLight('#e9f1ff', 0, 9, 1.3)
    lamp.position.set(x, 2.5, .2)
    scene.add(lamp)
    return lamp
  })

  const day = new T.Color('#8f9aa3'), tint = new T.Color(), fogTint = new T.Color()
  const bright = scene.userData.exposure as number | undefined
  const boards = scene.getObjectByName('road-boards')
  let now = { night: false, mode: 'Clear', k: .65, flash: 0 }
  scene.userData.enclose = (x: number, z: number) => {
    const e = enclosure(x, z), { night, mode, k, flash } = now
    const wet = mode === 'Rain' ? .45 * k : mode === 'Storm' ? k : 0
    const hot = mode === 'Hot summer' ? k : 0, mist = mode === 'Fog' ? k : 0
    tint.copy(day)
    if (hot) tint.lerp(fogTint.set('#a9c6de'), hot)
    if (wet) tint.lerp(fogTint.set('#566068'), Math.min(1, wet * 1.2))
    if (mist) tint.lerp(fogTint.set('#aab2b2'), mist)
    if (night) tint.set(mist ? '#1a2029' : '#0b111b')
    tint.multiplyScalar(1 - .55 * e)
    tint.lerp(fogTint.set('#dfe8ff'), flash * .5 * (1 - .6 * e))
    ;(scene.background as T.Color).copy(tint)
    const fog = scene.fog as T.Fog
    fog.color.copy(tint)
    fog.near = 30 - 26 * mist - 16 * Math.min(1, wet)
    fog.far = 140 - 108 * mist - 60 * Math.min(1, wet)
    sky.color.set(night ? '#6f84b4' : '#a9b6c4')
    sky.intensity = (1.5 - 1.28 * e) * (night ? .24 : 1 - .3 * Math.min(1, wet)) + flash * 2.2 * (1 - .7 * e)
    sun.color.set(night ? '#9db4e8' : hot ? '#ffd08a' : '#ffe8c4')
    sun.intensity = 1.1 * (1 - e) * (night ? .14 : (1 + .9 * hot) * (1 - .8 * Math.min(1, wet)) * (1 - .6 * mist))
  }

  return (time: number, at: T.Vector3) => {
    const mode = select?.value ?? 'Clear', night = clock?.value === 'night', k = Number(amount?.value ?? 65) / 100
    const flash = mode === 'Storm' ? Math.pow(Math.max(0, Math.cos(time * .78)), 130) * k : 0
    if (night !== now.night) boards?.userData.setNight(night)
    now = { night, mode, k, flash }
    scene.userData.enclose(at.x, at.z)
    if (bright !== undefined) scene.userData.exposure = night ? bright * .92 : bright
    for (const lamp of lamps) lamp.intensity = night ? 26 : 0
    for (const lamp of tubes) lamp.intensity = night ? 11 : 0
    const wet = mode === 'Rain' ? .45 * k : mode === 'Storm' ? k : 0
    rainLight.value = night ? .55 + flash * .45 : 1
    road(time, wet)
    for (const shower of lane) shower(time, wet)
  }
}
