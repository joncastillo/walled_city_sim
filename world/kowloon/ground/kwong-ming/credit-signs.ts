import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { weatherBoard } from '../../../../components/signs/shop-board'
import { notice } from '../../shops/shared/notices'
import { tag } from '../../../../engine/tag'
import { lot as meiLot, stair as meiStair } from '../../buildings/mei-building/plan'
import { lot as wingLot, door as wingDoor } from '../../buildings/kwong-wing/site'

// A modern credit, not a 1989 sign: which AI system built each building. An enamel plate by each street door.
const size = { width: .56, height: .36 }

function plate(name: string, maker: string, seed: number) {
  const w = 576, h = 368
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#e8dfc6'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#8e1b14'
    c.lineWidth = 14
    c.strokeRect(14, 14, w - 28, h - 28)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const line = (text: string, y: number, px: number, color: string) => {
      c.fillStyle = color
      c.font = 'bold ' + px + 'px "Arial Narrow", Arial, sans-serif'
      c.fillText(text, w / 2, y, w - 70)
    }
    line(name, 90, 68, '#8e1b14')
    line('BUILT WITH', 172, 40, '#231d17')
    line(maker, 270, 62, '#231d17')
    weatherBoard(c, w, h, { kind: 'enamel', seed, frame: '#8e1b14' })
  })
  // A little of its own colour keeps it readable in the dark lane.
  const face = new T.MeshStandardMaterial({ map, roughness: .38, metalness: .15, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .16 })
  const mesh = new T.Mesh(new T.PlaneGeometry(size.width, size.height), face)
  // Lit live, so adding it leaves the baked light maps as they are.
  mesh.userData.excludeFromBake = true
  mesh.rotation.y = Math.PI / 2
  return mesh
}

export function creditSigns(g: T.Group) {
  const signs = [
    { key: 'credit-mei', mesh: plate("MEI'S BUILDING", 'ANTHROPIC CLAUDE SONNET', 11), x: meiLot.east, z: meiStair.entry + .74, y: 1.02,
      text: "Mei's building was built with Anthropic Claude Sonnet." },
    { key: 'credit-wing', mesh: plate('KWONG WING', 'OPENAI CHATGPT ASTRA', 23), x: wingLot.east + .21, z: wingDoor.to + .55, y: 1.2,
      text: 'Kwong Wing, Building 2, was built with OpenAI ChatGPT Astra.' },
  ]
  for (const { key, mesh, x, y, z, text } of signs) {
    mesh.position.set(x + .03, y, z)
    notice(g, mesh, key, text, size.width, size.height)
    g.add(tag(mesh, key))
  }
}
