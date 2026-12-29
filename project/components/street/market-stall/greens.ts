import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Four leaves share one map. Stagger the side veins and fade them into the margin.
function foliage() {
  const q = random(701)
  const map = canvasMap(512, 256, c => {
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(i * 128, 0)
      const green = c.createLinearGradient(0, 0, 0, 256)
      green.addColorStop(0, ['#587731', '#416328', '#507637', '#376034'][i])
      green.addColorStop(.62, ['#365d24', '#305626', '#49702b', '#284f28'][i])
      green.addColorStop(1, '#91ae57')
      c.fillStyle = green
      c.fillRect(0, 0, 128, 256)
      for (let j = 0; j < 950; j++) {
        c.fillStyle = q() < .5 ? 'rgba(208,218,96,.09)' : 'rgba(10,30,8,.12)'
        c.beginPath()
        c.ellipse(q() * 128, q() * 256, .4 + q() * 2, .5 + q() * 5, q() * 3, 0, 2 * Math.PI)
        c.fill()
      }
      for (const side of [-1, 1]) {
        const vein = c.createLinearGradient(64, 0, 64 + side * 60, 0)
        vein.addColorStop(0, 'rgba(188,209,123,.65)')
        vein.addColorStop(1, 'rgba(157,187,92,.08)')
        c.strokeStyle = vein
        for (let y = 221 - q() * 19; y > 46; y -= 22 + q() * 16) {
          const x = 64 + side * (46 + q() * 14)
          c.lineWidth = .7 + y / 162
          c.beginPath()
          c.moveTo(64, y)
          c.quadraticCurveTo(x - side * 12, y - 10, x, y - 29 - q() * 20)
          c.stroke()
        }
      }
      c.fillStyle = 'rgba(190,210,132,.76)'
      c.beginPath()
      c.moveTo(55, 256)
      c.quadraticCurveTo(63, 184, 64, 12)
      c.quadraticCurveTo(66, 184, 73, 256)
      c.fill()
      c.restore()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .56, side: T.DoubleSide })
}

// The stem ends at z = 0. Open the blade from its upper lip, then let the tip fall.
function blade(lane: number, layer: number, q: () => number) {
  const leaf = new T.PlaneGeometry(1, 1, 8, 14)
  const { position, uv } = leaf.attributes
  const length = .145 + q() * .039
  const phase = q() * Math.PI * 2
  const tile = Math.floor(q() * 4)
  const curl = q() * .006
  const lean = (q() - .5) * .009
  for (let i = 0; i < position.count; i++) {
    const u = 2 * uv.getX(i) - 1, t = uv.getY(i), along = t * length
    const fan = Math.sin(Math.min(1, along / .125) * Math.PI / 2)
    const edge = Math.sin(Math.PI * t)
    const ripple = Math.sin(phase + t * 19 + u * 2)
    const half = .0018 + (.016 + .013 * t) * edge ** .65
    const x = lane * (.015 + .057 * fan) + lean * t + u * half * (1 + .1 * ripple)
    const arch = (.009 + layer * .012) * fan + (.009 + curl) * edge
    const fold = .002 * Math.exp(-u * u * 35) + u * u * (.006 + .003 * ripple) + u * lean
    const y = layer * .015 + .0045 + arch + fold * edge
    position.setXYZ(i, x, y, -along)
    uv.setXY(i, (128 * tile + 4 + 120 * uv.getX(i)) / 512, .02 + .96 * t)
  }
  leaf.computeVertexNormals()
  return leaf
}

// A narrow red elastic follows the rounded corners of the nine stalks.
function binding() {
  const band = new T.TorusGeometry(.024, .0015, 8, 36)
  const p = band.attributes.position
  for (let i = 0; i < p.count; i++) {
    // Nine samples round each corner, with a straight run between corners.
    const step = i % 37 % 36
    const corner = Math.floor(step / 9)
    const a = (corner + step % 9 / 8) * Math.PI / 2
    const r = .0091 + Math.hypot(p.getX(i), p.getY(i)) - .024
    const x = (corner === 0 || corner === 3 ? .015 : -.015) + Math.cos(a) * r
    const y = (corner < 2 ? .015 : -.015) + Math.sin(a) * r
    p.setXYZ(i, x, y, p.getZ(i) * 2)
  }
  band.computeVertexNormals()
  return band
}

/** Tied choy sum on the estate table, in metres. Leave the right end for the radishes. */
export function greens(width: number, top: number, seed: number) {
  const g = new T.Group(), q = random(seed)
  const leaves: T.BufferGeometry[] = []
  // Taper only the end above the binding.
  const stalk = new T.CylinderGeometry(.0074, .0045, 1, 12, 4).rotateX(Math.PI / 2)
  const p = stalk.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) < -.49) continue
    const scale = .0074 / (.0045 + .0029 * (p.getZ(i) + .5))
    p.setXY(i, p.getX(i) * scale, p.getY(i) * scale)
  }
  stalk.computeVertexNormals()
  const skin = canvasMap(64, 128, c => {
    c.fillStyle = '#b7cb83'
    c.fillRect(0, 0, 64, 128)
    for (let x = 0; x < 64; x += 3) {
      c.fillStyle = x % 2 ? 'rgba(86,120,47,.2)' : 'rgba(255,249,183,.28)'
      c.fillRect(x, 0, 1, 128)
    }
  })
  const stems = new T.InstancedMesh(stalk, new T.MeshStandardMaterial({ map: skin, roughness: .48 }), 12 * 9)
  const ties = new T.InstancedMesh(binding(), new T.MeshStandardMaterial({ color: '#ad3022', roughness: .68 }), 12)
  let index = 0
  for (let n = 0; n < ties.count; n++) {
    const x = -width / 2 + .19 + (n % 6) * .25 + (q() - .5) * .012
    const z = (n < 6 ? -.207 : .16) + (q() - .5) * .012
    const pose = new T.Matrix4().makeRotationY((q() - .5) * .13)
    pose.setPosition(x, top + .0269, z)
    ties.setMatrixAt(n, pose.clone().multiply(new T.Matrix4().makeTranslation(0, 0, .074 + q() * .022)))
    for (let layer = -1; layer <= 1; layer++) {
      for (let lane = -1; lane <= 1; lane++) {
        const length = .129 + q() * .026
        const stem = new T.Matrix4().makeScale(1, 1, length)
        stem.setPosition(lane * .015, layer * .015, length / 2)
        stems.setMatrixAt(index++, stem.premultiply(pose))
        leaves.push(blade(lane, layer, q).applyMatrix4(pose))
      }
    }
  }
  g.add(stems, ties, new T.Mesh(mergeGeometries(leaves), foliage()))
  return g
}
