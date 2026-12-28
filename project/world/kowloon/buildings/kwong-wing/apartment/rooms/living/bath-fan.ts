import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { brass, lathe, part, slot } from '../../../../../../../components/household/ceiling-fan/fittings'
import { ceilingRose } from '../../../../../../../components/household/ceiling-fan/rose'
import { pullChain } from '../../../../../../../components/household/ceiling-fan/pull-chain'

// Inferred pressed cover. The openings face the walker, with a dark recess behind them.
function grille() {
  const ring = new T.Shape()
  const centre = new T.Path()
  ring.moveTo(0, .093)
  centre.moveTo(0, -.052)
  // Match both turned lips exactly while keeping the little half-round ends light.
  for (let i = 1; i < 96; i++) {
    const a = i * Math.PI / 48
    ring.lineTo(.093 * Math.sin(a), .093 * Math.cos(a))
    centre.lineTo(.052 * Math.sin(a), -.052 * Math.cos(a))
  }
  ring.holes.push(centre)
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12
    const vent = new T.Path()
    for (const r of [.084, .062]) {
      const start = r === .084 ? a - Math.PI / 2 : a + Math.PI / 2
      vent.absarc(r * Math.cos(a), r * Math.sin(a), .004, start, start + Math.PI, false)
    }
    ring.holes.push(vent)
  }
  const cover = new T.ExtrudeGeometry(ring, { depth: .002, bevelEnabled: false, curveSegments: 4 })
  const { uv, position } = cover.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + position.getX(i) * 5, .5 + position.getY(i) * 5)
  return cover.rotateX(-Math.PI / 2)
}

function oldEnamel() {
  const map = canvasMap(256, 256, c => {
    const r = random(913)
    c.fillStyle = '#cdc3a5'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 180; i++) {
      c.fillStyle = i % 3 ? '#8254220e' : '#fff6da21'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 3 + r() * 27, 3 + r() * 20, r() * Math.PI, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 900; i++) {
      const x = r() * 256, y = r() * 256
      c.fillStyle = i % 3 ? '#48321446' : '#fff5dc60'
      c.fillRect(x, y, .5 + r() ** 4 * 4, .5 + r())
      if (i % 53) continue
      c.fillStyle = '#86572e88'
      c.fillRect(x - 1, y - 1, 3, 2.5)
      c.fillStyle = '#522d17'
      c.fillRect(x, y, 1.5, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .001, roughness: .43, metalness: .24 })
}

// The lower part of the map runs root to tip. Leave a strip for the dull steel irons and their fasteners.
function paint() {
  const map = canvasMap(512, 256, c => {
    const r = random(413)
    const dust = c.createLinearGradient(0, 64, 0, 256)
    dust.addColorStop(0, '#b6ac90')
    dust.addColorStop(.18, '#cec4a5')
    dust.addColorStop(.82, '#c8bd9e')
    dust.addColorStop(.96, '#a99c80')
    dust.addColorStop(1, '#605744')
    c.fillStyle = dust
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#897e64'
    c.fillRect(0, 0, 512, 58)
    c.fillStyle = '#bf9d62'
    c.fillRect(0, 0, 64, 58)
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = i % 3 ? '#50392425' : '#fff4ca28'
      c.fillRect(r() * 512, r() * 256, 1 + r() ** 4 * 21, .5 + r())
    }
    for (let i = 0; i < 1700; i++) {
      const x = r() * 512
      c.fillStyle = i % 8 ? '#31291b66' : '#85512db0'
      c.beginPath()
      c.ellipse(x, 254 - r() ** 3 * (10 + x / 21), 1 + r() * 3, .5 + r(), -.2, 0, Math.PI * 2)
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0006, roughness: .52, metalness: .24 })
}

function rotor() {
  const pieces: T.BufferGeometry[] = []
  function add(shape: T.BufferGeometry, turn: number, finish: 'blade' | 'arm' | 'bolt') {
    const mesh = shape.index ? shape.toNonIndexed() : shape
    const { position: p, uv } = mesh.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      if (finish === 'blade') {
        uv.setXY(i, .01 + (x - .15) * 2, .375 + z * 5.55)
        p.setY(i, p.getY(i) - Math.max(0, x - .25) ** 2 * .059)
      } else if (finish === 'arm') uv.setXY(i, .51 + x * 1.8, .88 + z * .8)
      else uv.setXY(i, .06, .89)
    }
    mesh.computeVertexNormals()
    pieces.push(mesh.rotateX(.18).rotateY(turn))
  }
  const blade = new T.Shape()
  blade.moveTo(.15, -.034)
  blade.bezierCurveTo(.26, -.05, .48, -.069, .58, -.06)
  blade.bezierCurveTo(.65, -.055, .65, .055, .58, .06)
  blade.bezierCurveTo(.48, .069, .26, .05, .15, .034)
  blade.closePath()
  const arm = new T.Shape()
  arm.moveTo(.1023, -.014)
  arm.bezierCurveTo(.15, -.007, .14, -.032, .18, -.032)
  arm.quadraticCurveTo(.242, -.032, .242, 0)
  arm.quadraticCurveTo(.242, .032, .18, .032)
  arm.bezierCurveTo(.14, .032, .15, .007, .1023, .014)
  arm.closePath()
  const edge = { bevelThickness: .0005, bevelSize: .0005, bevelSegments: 1, curveSegments: 10 }
  for (let i = 0; i < 3; i++) {
    const turn = i * Math.PI * 2 / 3
    add(new T.ExtrudeGeometry(blade, { ...edge, depth: .002 }).rotateX(-Math.PI / 2).translate(0, .0005, 0), turn, 'blade')
    add(new T.ExtrudeGeometry(arm, { ...edge, depth: .004 }).rotateX(-Math.PI / 2).translate(0, -.0047, 0), turn, 'arm')
    for (const [x, z] of [[.173, .018], [.173, -.018], [.219, 0]]) {
      const washer = new T.CylinderGeometry(.008, .0076, .001, 16)
      add(washer.translate(x, -.0058, z), turn, 'arm')
      add(new T.CylinderGeometry(.006, .0055, .0036, 6).translate(x, -.0082, z), turn, 'bolt')
    }
  }
  return mergeGeometries(pieces)
}

// 1A, metres below the slab. Keep the blade sweep inside the nearest bed hanger.
export function bathFan(phase: number) {
  const g = new T.Group()
  const enamel = oldEnamel()
  g.add(ceilingRose(enamel))
  part(g, lathe([
    [.09, -.281], [.096, -.281], [.101, -.278], [.1, -.267], [.095, -.252], [.083, -.24],
    [.046, -.226], [.031, -.211], [.021, -.188], [.018, -.165], [.013, -.16], [.013, -.07],
  ], 64), enamel)
  // The drive drum runs between two narrow shadow gaps.
  part(g, lathe([[.09, -.309], [.09, -.281]], 64), slot)
  part(g, lathe([
    [.09, -.307], [.1, -.307], [.1015, -.305], [.1015, -.285], [.1, -.283], [.09, -.283],
  ], 64), brass)
  part(g, lathe([[.093, -.33], [.098, -.326], [.101, -.319], [.101, -.311], [.098, -.309], [.09, -.309]], 96), enamel)
  part(g, grille(), enamel, 0, -.33)
  part(g, new T.CircleGeometry(.095, 64).rotateX(Math.PI / 2), slot, 0, -.322)
  part(g, lathe([[0, -.369], [.007, -.369], [.023, -.367], [.034, -.36], [.042, -.35], [.05, -.35], [.052, -.33]], 96), enamel)
  const pull = pullChain()
  pull.position.set(0, -.376, 0)
  g.add(pull)
  const blades = part(g, rotor(), paint(), 0, -.295)
  blades.userData.live = true
  blades.rotation.y = phase
  blades.onBeforeRender = () => {
    blades.rotation.y = phase + performance.now() * .0019
    blades.updateMatrixWorld()
  }
  return g
}
