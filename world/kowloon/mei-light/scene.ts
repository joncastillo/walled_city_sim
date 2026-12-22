// The room the light bake sees: Mei's home with everything that stands in it, cut out of the whole building.
import * as T from 'three'
import { loadPainted } from '../../../materials/painted'
import { loadRoomProps } from '../../../components/household/room-props'
import { loadHomeProps } from '../../../components/household/home-props'
import { loadTradeProps } from '../../../components/household/trade-props'
import { loadWaterCan } from '../../../components/household/water-can'
import { loadGoods } from '../../../components/retail/goods'
import { loadProduce } from '../../../components/retail/produce'
import { loadRubbish } from '../../../components/props/rubbish'
import { stand } from '../interiors/furnishing'
import { building, meiHome } from '../buildings/mei-building'

const { floor: meiFloor, floorY, inner, lampGlass, toilet } = meiHome
const home = new T.Box3(new T.Vector3(inner.west - .4, floorY(meiFloor) - .3, inner.north - .4),
  new T.Vector3(toilet.east + .1, floorY(meiFloor + 2), inner.south + .4))
// People move, so they neither take nor throw a fixed shadow.
const people = /mum|child|dad|person|people/

export async function meiRoom(time: 'day' | 'night') {
  // Everything the game loads before it furnishes a room.
  await Promise.all([loadRoomProps(), loadHomeProps(), loadTradeProps(), loadWaterCan(), loadGoods(), loadProduce(), loadRubbish(), loadPainted()])
  const built = new T.Group()
  building.build(built)
  const floors = building.floors()
  // Her room and corner on 4 / F, and only the loft over the corner above it.
  for (const [n, south] of [[meiFloor, inner.south], [meiFloor + 1, meiHome.stairSouth]])
    stand(built, floorY(n), floors[n - 1].items.filter(([name, x, z]) => !people.test(name) && x < meiHome.stairWest && z < south))
  built.updateMatrixWorld(true)
  const bounds = new T.Box3(), gone: T.Object3D[] = []
  const plains = new Map<T.Material, T.Material>()
  const dark = new T.MeshStandardMaterial({ color: '#202020' })
  built.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    if (o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh || !bounds.setFromObject(o).intersectsBox(home)) return void gone.push(o)
    // The baker reads one colour from each finish: give it a plain one, keeping only the lamps glowing.
    const m = (Array.isArray(o.material) ? o.material[0] : o.material) as T.MeshStandardMaterial
    if (m === lampGlass as T.Material) {
      if (time === 'day') o.material = dark
      // A bare bulb is too small a source to sample: bake it as a larger globe.
      else if (o.geometry.type === 'SphereGeometry') o.geometry = o.geometry.clone().scale(2.6, 2.6, 2.6)
      return
    }
    if (m.transparent) return
    let plain = plains.get(m)
    if (!plain) {
      const color = m.color?.clone() ?? new T.Color('#808080')
      const data = (m.map as T.DataTexture | null)?.image?.data as Uint8Array | undefined
      if (data) {
        const sum = [0, 0, 0]
        for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c]
        const [r, g, b] = sum.map(v => v / (data.length / 4) / 255)
        color.multiply(new T.Color().setRGB(r, g, b, T.SRGBColorSpace))
      }
      plain = new T.MeshStandardMaterial({ color, metalness: m.metalness ?? 0, map: data ? null : m.map ?? null })
      plains.set(m, plain)
    }
    o.material = plain
  })
  for (const o of gone) o.removeFromParent()
  if (time === 'day') {
    // Daylight comes in at the room window, the green window over the stair and the toilet vent.
    const sky = new T.MeshBasicMaterial()
    const pane = (x: number, y: number, z: number, w: number, h: number) => {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), sky)
      mesh.position.set(x, y, z)
      mesh.rotation.y = z > 0 ? Math.PI : 0
      built.add(mesh)
    }
    pane(-6.85, floorY(meiFloor) + 1.55, inner.south - .07, 1, 1)
    for (const n of [meiFloor, meiFloor + 1]) pane(inner.west + 1.4, floorY(n) + 1.65, inner.north + .07, 1, .85)
    const t = toilet
    pane((t.vent.from + t.vent.to) / 2, floorY(meiFloor) + 1.87, t.south - .03, .4, .3)
  }
  built.userData.quadsOnly = true
  return built
}
