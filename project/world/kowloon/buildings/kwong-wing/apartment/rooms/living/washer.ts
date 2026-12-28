import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { cabinet, drainHose } from './washer-case'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glossEnamel } from '../../../../../../../materials/enamel'
import { lightGraphics } from '../../../../../../../../engine/quality'
import { cotton } from '../../layouts/bedding'
import { washerControls } from './washer-controls'

// Flat 1B, in metres. Keep the shared top loader's footprint, colours and dial centres.
// The plan locates the machine under the loft. Its construction is inferred.
const tubZ = .063
const segments = lightGraphics ? 36 : 72

function lidGlass() {
  const map = canvasMap(384, 384, c => {
    const rand = random(1925)
    c.fillStyle = '#82aaa0'
    c.fillRect(0, 0, 384, 384)
    // Dried droplets collect largely beyond the reach of a wipe.
    for (let i = 0; i < 260; i++) {
      const a = rand() * Math.PI * 2
      const radius = 189 - rand() ** 3 * 172
      c.beginPath()
      c.arc(192 + radius * Math.cos(a), 192 + radius * Math.sin(a), .5 + rand() * 2.2, a, a + rand() * 6)
      c.strokeStyle = 'rgba(244,240,209,.44)'
      c.lineWidth = .8
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({
    map, roughness: .15, transparent: true, opacity: .48, depthWrite: false,
  })
}

function deck(seal = false) {
  // Cut through the deck so the basket can sit below the lid.
  const outline = new T.Shape()
  outline.moveTo(-.25, -.268)
  outline.lineTo(.25, -.268)
  outline.quadraticCurveTo(.28, -.268, .28, -.238)
  outline.lineTo(.28, .238)
  outline.quadraticCurveTo(.28, .268, .25, .268)
  outline.lineTo(-.25, .268)
  outline.quadraticCurveTo(-.28, .268, -.28, .238)
  outline.lineTo(-.28, -.238)
  outline.quadraticCurveTo(-.28, -.268, -.25, -.268)
  const hole = new T.Path()
  hole.absarc(0, -tubZ, seal ? .18 : .174, 0, Math.PI * 2, true)
  outline.holes.push(hole)
  const geo = new T.ExtrudeGeometry(outline, {
    depth: .054, bevelSize: .005, bevelThickness: .005, bevelSegments: 3, curveSegments: segments / 2,
  })
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + uv.getX(i), .5 + uv.getY(i))
  geo.rotateX(-Math.PI / 2)
  // Centre the deck and its narrower rubber seal about their respective heights.
  geo.translate(0, -.027, 0)
  if (seal) geo.scale(.974, .021 / .064, .97)
  return geo
}

// A single continuous piece of checked cotton with gathered folds and a tucked edge.
function load() {
  const geo = new T.BufferGeometry()
  const rows = lightGraphics ? 18 : 42
  const points = [], uv = [], indices = []
  for (let j = 0; j <= rows + 1; j++) {
    const t = Math.min(j / rows, 1)
    for (let i = 0; i < segments; i++) {
      const angle = i * 2 * Math.PI / segments
      const r = j > rows ? .155 : .152 * t
      const x = r * Math.cos(angle)
      const z = r * Math.sin(angle)
      const bend = x + .029 * Math.sin(31 * z + x * 6)
      const crest = Math.sin(95 * bend + 2 * Math.cos(44 * z))
      const y = .797 + .012 * Math.sin(33 * x + 18 * z) - .017 * crest ** 4 - .013 * t ** 6
      points.push(x, j > rows ? .753 : y, z)
      uv.push(.5 + bend * 3, .5 + z * 3)
      if (!j) continue
      const a = j * segments + i, b = j * segments + (i + 1) % segments
      indices.push(a - segments, b, a)
      if (j > 1) indices.push(a - segments, b - segments, b)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function washer1B(machine: T.Object3D) {
  machine.clear()
  const rubber = new T.MeshStandardMaterial({ color: '#343b37', roughness: .79 })
  const trim = glossEnamel('#ded7bc', { chips: 0, roughness: .4 })
  const jade = glossEnamel('#7f9c92', { chips: .12 })
  const steel = new T.MeshStandardMaterial({ color: '#adb6af', metalness: .58, roughness: .32 })
  function part(geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
    const mesh = new T.Mesh(geo, material)
    mesh.position.set(x, y, z)
    machine.add(mesh)
    return mesh
  }
  function turned(profile: number[][], mat: T.Material) {
    const path = profile.map(([r, y]) => new T.Vector2(r / 1000, y / 1000))
    part(new T.LatheGeometry(path, segments), mat, 0, 0, tubZ)
  }

  for (const x of [-.21, .21]) for (const z of [-.19, .19]) {
    part(new T.CylinderGeometry(.024, .029, .033, 16), rubber, x, .017, z)
    part(new T.CylinderGeometry(.017, .017, .009, 16), steel, x, .0385, z)
  }
  part(new RoundedBoxGeometry(.533, .043, .51, 2, .009), rubber, 0, .065, 0)
  part(cabinet(), glossEnamel('#d3d5c6', { chips: .55 }), 0, .417, 0)
  part(drainHose(), rubber, 0, 0, 0)
  part(deck(true), rubber, 0, .758, 0)
  part(deck(), jade, 0, .801, 0)
  part(new RoundedBoxGeometry(.54, .172, .118, 3, .023), trim, 0, .920, -.207)
  washerControls(machine)

  // Profiles in mm, running up the outside and back down the bore.
  turned([[0, 749], [165, 749], [166, 821], [164, 825], [159, 825], [157, 822], [157, 752], [0, 752]], steel)
  part(load(), cotton('checkBlue'), 0, 0, tubZ)
  turned([[187, 834], [188, 837], [185, 840], [154, 840], [153, 836], [154, 827], [165, 827],
    [167, 831], [168, 834], [187, 834]], rubber)
  turned([[183, 841], [188, 844], [188, 853], [184, 859], [178, 861], [153, 861],
    [150, 858], [150, 846], [154, 841], [183, 841]], trim)
  part(new T.CylinderGeometry(.149, .149, .006, segments), lidGlass(), 0, .852, tubZ)

  for (const x of [-.12, .12]) {
    part(new RoundedBoxGeometry(.055, .016, .037, 2, .004), trim, x, .842, -.119)
    part(new T.CylinderGeometry(.009, .009, .049, 20).rotateZ(Math.PI / 2), steel, x, .860, -.119)
    part(new RoundedBoxGeometry(.024, .005, .065, 1, .002), steel, x, .864, -.077)
    part(new T.CylinderGeometry(.004, .005, .002, 12), steel, x, .868, -.055)
  }
  // Raised bridge with finger clearance over the glass.
  for (const x of [-.055, .055])
    part(new RoundedBoxGeometry(.018, .024, .014, 2, .003), trim, x, .8735, .217)
  part(new RoundedBoxGeometry(.134, .014, .029, 2, .006), trim, 0, .893, .217)
}
