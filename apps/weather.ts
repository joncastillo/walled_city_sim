import * as T from 'three'

export function weather(scene: T.Scene) {
  const select = document.querySelector<HTMLSelectElement>('#weather')!
  const amount = document.querySelector<HTMLInputElement>('#amount')!
  const fill = new T.HemisphereLight(0xffd39a, 0x6e4629, 0)
  scene.add(fill)
  const fog = scene.fog as T.FogExp2
  const ambient = scene.children.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight
  return (time: number) => {
    const k = Number(amount.value) / 100
    const mode = select.value
    const storm = mode === 'Storm',
      hot = mode === 'Hot summer',
      mist = mode === 'Fog'
    const rain = storm ? 1 : mode === 'Rain' ? 0.45 : 0
    const lightning = storm ? Math.pow(Math.max(0, Math.cos(time * 0.78)), 130) * k : 0
    fill.intensity = hot ? 1.32 * k : lightning * 1.7
    fill.color.set(hot ? '#ffc068' : '#badaff')
    ambient.intensity = 0.265 - (storm ? 0.125 * k : 0)
    fog.density = 0.045 + k * (mist ? 0.26 : storm ? 0.103 : hot ? 0.031 : 0.058)
    fog.color.set(hot ? '#a47446' : mist ? '#90a6a5' : '#223538')
    return rain * k
  }
}
