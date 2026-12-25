import { liveUniform } from '../../../engine/ready-made/live-uniforms'
import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { poolGain } from '../../../engine-project/lighting/look'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// 0 by day, 1 at night. The weather sets it; lamp heads and light pools follow it.
export const lampLevel = liveUniform('lamp-level', 0)
// Real lights, only so nearby walls and cars take the glow. The weather sets their strength.
export const lampLights: T.PointLight[] = []

function follow(material: T.MeshBasicMaterial, dayColor: number) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.uniforms.poolGain = poolGain
    shader.fragmentShader = 'uniform float lamp; uniform float poolGain;\n' + shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * float(' + dayColor + '), diffuseColor.rgb, lamp);\n' + (material.transparent ? ' diffuseColor.a *= lamp * poolGain;\n' : ''))
  }
  return material
}

const poolMap = () => canvasMap(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, '#ffc47ac8')
  g.addColorStop(.45, '#ff9d4a70')
  g.addColorStop(1, '#ff8a3a00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})

// A pressed refractor bowl: rings and ribs, with grime and dead insects settled in the bottom.
const refractor = () => canvasMap(256, 128, c => {
  c.fillStyle = '#d8d4c6'
  c.fillRect(0, 0, 256, 128)
  for (let x = 0; x < 256; x += 8) { c.fillStyle = '#8f8a7a'; c.fillRect(x, 0, 2, 128); c.fillStyle = '#f4f1e6'; c.fillRect(x + 3, 0, 2, 128) }
  for (let y = 10; y < 128; y += 14) { c.fillStyle = '#9b9584'; c.fillRect(0, y, 256, 2) }
  // The bottom of the picture is the lowest point of the bowl.
  for (let i = 0; i < 240; i++) {
    c.fillStyle = i % 3 ? '#5a513c70' : '#241f16b0'
    c.fillRect(i * 97 % 256, 128 - (i * 53 % 61) * (i * 29 % 61) / 110, 1 + i % 4, 1 + i % 3)
  }
})

// A column in two diameters on a flanged base, with its service door, bolts and painted number.
function mast(g: T.Group, steel: T.Material, height: number) {
  const profile = [[.19, 0], [.19, .025], [.125, .04], [.12, .62], [.135, .645], [.135, .69], [.09, .74], [.078, height * .45],
    [.092, height * .45 + .03], [.092, height * .45 + .09], [.064, height * .45 + .13], [.052, height - .14], [.064, height - .11], [.064, height - .04], [0, height]]
  const column = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 20)
  // Lay the paint by height in metres, or one picture stretches up the whole column.
  const at = column.attributes.position, uv = column.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setY(i, at.getY(i) * 1.6)
  g.add(new T.Mesh(column, steel))
  // A rough concrete collar where the column was set into the pavement, and the damp, fouled ring round it.
  const collar = new T.Mesh(new T.CylinderGeometry(.22, .26, .035, 9), aged('#6e695f'))
  collar.position.y = .012
  g.add(collar, contactShadow(.95, .95, .002))
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * .158, z = Math.sin(a) * .158
    rod(g, [x, .025, z], [x, .058, z], .014, steel, 6)
  }
  box(g, [0, .36, .119], [.115, .36, .018], steel)
  for (const y of [.22, .5]) rod(g, [0, y, .125], [0, y, .134], .009, '#1f1d19', 8)
  // Layers of bills pasted round the column and half scraped off again.
  const bills = canvasMap(256, 128, c => {
    c.clearRect(0, 0, 256, 128)
    for (const [x, y, w, h, ink] of [[10, 14, 70, 96, '#c9bc97'], [96, 30, 60, 74, '#a9584a'], [176, 8, 66, 88, '#bdb8a6']] as const) {
      c.fillStyle = ink; c.fillRect(x, y, w, h)
      c.fillStyle = 'rgba(30,24,16,.7)'
      for (let k = 0; k < 7; k++) c.fillRect(x + 8, y + 10 + k * (h - 18) / 7, (w - 16) * (k % 3 ? .9 : .55), k ? 3 : 8)
    }
    for (let i = 0; i < 260; i++) c.clearRect(i * 97 % 256, i * 53 % 128, 2 + i % 9, 1 + i % 5)
  })
  const wrap = new T.Mesh(new T.CylinderGeometry(.1125, .117, .28, 20, 1, true, .7, 4.6), new T.MeshLambertMaterial({ map: bills, alphaTest: .5 }))
  wrap.position.y = .96
  g.add(wrap)
  const plate = new T.Mesh(new T.CylinderGeometry(.087, .087, .2, 12, 1, true, -.7, 1.4), new T.MeshLambertMaterial({ map: canvasMap(128, 160, c => {
    c.fillStyle = '#ded8c4'
    c.fillRect(0, 0, 128, 160)
    c.fillStyle = '#1c1a15'
    c.textAlign = 'center'
    c.font = 'bold 44px Arial,sans-serif'
    c.fillText('KC', 64, 62)
    c.fillText('4127', 64, 118)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 2 ? '#6b4a2a55' : '#2a251c44'
      c.fillRect(i * 37 % 128, i * 61 % 160, 2 + i % 5, 2 + i % 3)
    }
  }) }))
  plate.position.set(0, 1.5, .002)
  g.add(plate)
}

// A 1980s curved-arm road lamp: the pole stands at the origin and the head hangs `reach` metres toward +Z.
// The pool of light on the road is a decal, so lamps cost no dynamic light.
export function lampPost(reach = 1.5, height = 7.2) {
  const g = new T.Group(), steel = aged('#5c5f5a')
  mast(g, steel, height)
  const arm = new T.CatmullRomCurve3([[0, height - .12, 0], [0, height + .3, reach * .25], [0, height + .36, reach * .62], [0, height + .17, reach - .32]].map(p => new T.Vector3(...p as [number, number, number])))
  g.add(new T.Mesh(new T.TubeGeometry(arm, 24, .042, 10), steel))
  // A brace under the bend, as on the older swan neck columns.
  rod(g, [0, height - .55, .03], [0, height + .27, reach * .4], .016, steel, 6)
  // Cast head: a humped hood over a shallow dished glass, hinged at the neck.
  const hood = new T.Mesh(new T.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel)
  hood.scale.set(.19, .13, .4)
  hood.position.set(0, height + .07, reach)
  const lip = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24), steel)
  lip.scale.set(.2, .035, .41)
  lip.position.set(0, height + .06, reach)
  rod(g, [0, height + .17, reach - .46], [0, height + .12, reach - .3], .065, steel, 12)
  const glass = follow(new T.MeshBasicMaterial({ color: '#ffd9a0', map: refractor() }), .42)
  const bowl = new T.Mesh(new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glass)
  bowl.scale.set(.155, .1, .31)
  bowl.position.set(0, height + .045, reach + .02)
  g.add(hood, lip, bowl)
  const pool = new T.Mesh(new T.PlaneGeometry(11, 11), follow(new T.MeshBasicMaterial({
    map: poolMap(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
  }), 0))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0, .012, reach + .6)
  pool.renderOrder = 3
  g.add(pool)
  const bulb = new T.PointLight('#ffc88c', 0, 16, 1.7)
  bulb.position.set(0, height - .4, reach)
  lampLights.push(bulb)
  g.add(bulb)
  return g
}
