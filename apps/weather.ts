import * as T from 'three'

import { daylight } from '../world/kowloon/south/walk/daylight'

export function weather(scene: T.Scene, low: boolean) {
  const exterior = daylight(scene, low)
  const select = document.querySelector<HTMLSelectElement>('#weather')!
  const amount = document.querySelector<HTMLInputElement>('#amount')!
  const fill = new T.HemisphereLight(0xffd39a, 0x6e4629, 0)
  scene.add(fill)
  const fog = scene.fog as T.FogExp2
  const ambient = scene.children.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight
  return (time: number, pos: T.Vector3) => {
    const k = Number(amount.value) / 100
    const mode = select.value
    const storm = mode === 'Storm',
      hot = mode === 'Hot summer',
      mist = mode === 'Fog'
    const rain = storm ? 1 : mode === 'Rain' ? 0.45 : 0
    const lightning = storm ? Math.pow(Math.max(0, Math.cos(time * 0.78)), 130) * k : 0
    fill.color.set(hot ? '#ffc068' : '#badaff')
    ambient.intensity = 0.265 - (storm ? 0.125 * k : 0)
    fog.density = 0.021 + k * (mist ? 0.16 : storm ? 0.036 : 0.018)
    fog.color.set(hot ? '#a47446' : mist ? '#90a6a5' : '#223538')
    const open = exterior(time, pos, rain * k, hot ? k : 0, mist ? k : 0)
    fill.intensity = (hot ? 0.24 * k : lightning * 0.14) + open * (1.65 + lightning * 2)
    return rain * k
  }
}
