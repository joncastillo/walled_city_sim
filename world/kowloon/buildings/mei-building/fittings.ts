// Draws a fitting at every lamp of lights.ts that has one, from the Blender parts lamp-tube.glb and lamp-bulb.glb
// (tools-project/blender/b1/lamps.py). After U09 and public/references/city2.jpg; where each one hangs is inferred.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { fittedLamps, type Lamp } from './lights'

// Lit whatever the time of day: no daylight reaches these lamps' rooms or stair to speak of.
const tubeGlass = new T.MeshBasicMaterial({ color: '#eef4e4' })
const bulbGlass = new T.MeshBasicMaterial({ color: '#ffdfa6' })

export function lampFitting(g: T.Object3D, lamp: Lamp) {
  const [x, y, z] = lamp.at
  const put = (name: string, at: [number, number, number]) => {
    if (!b1Part(g, name)) return
    const part = g.children[g.children.length - 1]
    part.position.set(...at)
    part.traverse(o => {
      o.userData.excludeFromBake = true
      if (!(o instanceof T.Mesh)) return
      const finish = (o.material as T.Material).name
      if (finish.startsWith('lamp-glow')) o.material = finish.includes('bulb') ? bulbGlass : tubeGlass
    })
    return part
  }
  // A drop of flex from the fitting up to its rose on the ceiling.
  const hang = (at: number, from: number) => {
    put('lamp-flex', [at, from, z])?.scale.setY(Math.max(.001, lamp.ceiling - from))
    put('lamp-rose', [at, lamp.ceiling, z])
  }
  if (lamp.kind === 'bulb') {
    put('lamp-bulb-glass', lamp.at)
    put('lamp-bulb-holder', lamp.at)
    hang(x, y + .11)
    return
  }
  // On the stair landings the drawn tube is cut short to pass between the water pipes.
  const length = lamp.place === 'landing' ? .52 : lamp.length
  put('lamp-tube-batten', lamp.at)?.scale.setX(length + .05)
  put('lamp-tube-glass', lamp.at)?.scale.setX(length)
  put('lamp-tube-end', [x - length / 2, y, z])
  put('lamp-tube-end', [x + length / 2, y, z])?.rotateY(Math.PI)
  for (const side of [-1, 1]) hang(x + side * length * .36, y + .058)
}

export function floorFittings(g: T.Object3D) {
  for (const lamp of fittedLamps()) lampFitting(g, lamp)
}
