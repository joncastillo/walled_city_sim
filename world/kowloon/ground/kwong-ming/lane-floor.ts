import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { carrierBag } from '../../../../components/props/carrier-bag'
import { scrapPipe } from '../../../../components/plumbing/scrap-pipe'
import { openGutter } from '../../../../components/plumbing/open-gutter'
import { lightGraphics } from '../../../../engine/quality'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { cloneFinish } from '../../../../engine/lighting/surface-bake'
import { southEdge } from '../../survey/map'

// The wet lane floor in P22: a cast iron cover, a tiled drain plate, a shallow gutter with its grey pipe,
// broken slab at the edges and litter. Positions and sizes are inferred. All of it stays low enough to walk over.
const speckle = (base: string, tones: string[], seed: number, n: number) => canvasMap(256, 256, c => {
  const r = random(seed)
  c.fillStyle = base; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < n; i++) {
    c.fillStyle = tones[i % tones.length]
    c.beginPath(); c.arc(r() * 256, r() * 256, .6 + r() * r() * 7, 0, 7); c.fill()
  }
})

// A mosaic landing at the foot of the stair, its moulded ridges towards the street.
export function stairMosaic() {
  const landing = new T.Mesh(new T.PlaneGeometry(.66, 1.02), new T.MeshStandardMaterial({ map: mosaic(), color: '#8d8a7e', roughness: .24 }))
  landing.rotation.set(-Math.PI / 2, 0, Math.PI)
  landing.position.set(-1.4, .008, -1.1)
  return landing
}

function mosaic() {
  return canvasMap(128, 448, c => {
    const r = random(211), tones = ['#b9b5a4', '#a7a99c', '#c4bdaa', '#8f9a94', '#9d8a72', '#5a2b26', '#3c4446']
    c.fillStyle = '#2c2a24'; c.fillRect(0, 0, 128, 448)
    for (let y = 0; y < 28; y++) for (let x = 0; x < 7; x++) {
      c.fillStyle = tones[Math.floor(r() * (r() < .82 ? 4 : 7))]
      c.fillRect(x * 14.5 + 26, y * 16 + 1, 12, 14)
    }
    // Three ridges moulded along the inner edge.
    c.fillStyle = '#8b897c'; c.fillRect(0, 0, 24, 448)
    c.fillStyle = '#23231f'; for (const x of [5, 12, 19]) c.fillRect(x, 0, 3, 448)
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(30,24,14,.35)'; c.fillRect(r() * 128, r() * 448, 1 + r() * 5, 1 + r() * 4) }
  })
}

// Smooth noise from a hashed grid, 0 to 1.
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15

// Grit and pocks as a height map, for the glints on wet concrete.
function grit(seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      const v = r() < .5 ? 40 : 205, s = .7 + r() * r() * 4
      c.fillStyle = `rgba(${v},${v},${v},${.25 + r() * .45})`
      c.beginPath(); c.arc(r() * 256, r() * 256, s, 0, 7); c.fill()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// A rough broken piece of concrete, faceted, flattened and sunk into the floor.
function lump(g: T.Group, material: T.Material, x: number, z: number, w: number, h: number, d: number, seed: number) {
  const geo = mergeVertices(new T.IcosahedronGeometry(1, w > .1 ? (lightGraphics ? 5 : 12) : (lightGraphics ? 1 : 2)).deleteAttribute('normal').deleteAttribute('uv'))
  const p = geo.attributes.position
  // Flat breaks: whatever stands past one of these planes is cut back onto it, so a lump has faces and arrises.
  const r = random(Math.round(seed * 100) + 7), at = new T.Vector3()
  const breaks = Array.from({ length: 6 }, () => ({ n: new T.Vector3(r() - .5, r() * .5, r() - .5).normalize(), far: .5 + r() * .3 }))
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    for (const { n, far } of breaks) at.addScaledVector(n, -Math.max(0, at.dot(n) - far))
    const { x: a, y: b, z: c } = at
    const k = .65 + .55 * fbm(a * 2.2 + seed * 3, c * 2.2 + b) + .14 * noise(a * 9 + seed, c * 9 - b * 7)
    p.setXYZ(i, a * k * w, Math.min(b, .3 + .25 * noise(a * 5, c * 5 + seed)) * k * h, c * k * d)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) * 3, p.getZ(i) * 3]).flat(), 2))
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, material)
  m.position.set(x, -.012, z)
  m.rotation.y = seed % .6
  g.add(m)
}

// What the wet road throws back: the pale slot of sky between the roofs, lying along the lane both ways, so
// water shows silver when seen down the alley (P22) and stays dark when seen across it.
let slot: T.Texture | undefined
export function skySlot() {
  if (slot) return slot
  slot = canvasMap(512, 256, c => {
    const r = random(317)
    c.fillStyle = '#10161a'; c.fillRect(0, 0, 512, 256)
    // The columns at a quarter and three quarters across are the two directions along the lane.
    for (const at of [128, 384]) for (let i = 0; i < 90; i++) {
      const x = at + (r() - .5) * r() * 150, y = 10 + r() * 112, wide = 4 + r() * 16, high = 6 + r() * 30
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      glow.addColorStop(0, `rgba(${r() < .8 ? '196,214,230' : '240,214,176'},${.2 + r() * .4})`); glow.addColorStop(1, 'rgba(190,210,230,0)')
      c.save(); c.translate(x, y); c.scale(wide, high); c.fillStyle = glow; c.fillRect(-1, -1, 2, 2); c.restore()
    }
  })
  slot.mapping = T.EquirectangularReflectionMapping
  return slot
}

// How far inside the ragged outline of the glaze a point lies, 0 to 1. The glaze thins out raggedly before its
// sheet ends, so no straight edge shows against the paving. The finer noise breaks its margin into tongues
// and islands.
const glazed = (x: number, z: number, from = -.16, to = .14) => T.MathUtils.smoothstep(
  Math.min(.95 - Math.abs(x), -1 - z, z + 5.2) - fbm(x * 3.1 + 9, z * 2.6 + 5) * .55
    - (noise(x * 13 + 2, z * 11) - .5) * .16, from, to)

// How much water lies on a point of the road, 0 to 1. The trodden middle holds a near unbroken film; toward
// the walls it breaks up into patches among the silt. It dies out on its own ragged line, not on the glaze's.
function water(x: number, z: number) {
  const reach = T.MathUtils.smoothstep(
    Math.min(.95 - Math.abs(x), -1 - z, z + 5.2) - fbm(x * 1.7 + 31, z * 1.3 + 17) * .6, -.05, .35)
  // Broad pools drawn out along the fall of the road, broken by the grit standing out of them.
  const v = z + 5.2, n = fbm(x * 5.5 + 5, v * 2.1) + .3 * noise(x * 26, v * 19) + .12 * noise(x * 57 + 1, v * 49) - .21
  const middle = 1 - T.MathUtils.smoothstep(Math.abs(x - .12), .2, .62)
  const pool = (1 - T.MathUtils.smoothstep(n - middle * .13, .34, .47)) * (.35 + .65 * middle)
  // Concrete stays dark and damp for a hand or two round each pool.
  const damp = .3 * (1 - T.MathUtils.smoothstep(n - middle * .13, .36, .68))
  return Math.max(pool, damp) * reach
}

// A lumpy glaze of wet grit and crumbled concrete over the old slab, as in P22. Its heights are the lift over the
// paving, which dressGlaze() lays it on: just under it where the gutter and cover are and where it runs out. Its
// colours only shade the paving's own finish, and are 1 where it runs out.
function wetCrust(g: T.Group) {
  const density = lightGraphics ? 25 : 100
  const geo = new T.PlaneGeometry(1.9, 4.2, Math.round(1.9 * density), Math.round(4.2 * density))
  geo.rotateX(-Math.PI / 2).translate(0, 0, -3.1)
  const p = geo.attributes.position, colour: number[] = [], wetness: number[] = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const gutter = -.2 + .016 * Math.sin((-1.45 - z) / .28 * 1.3) + (-1.45 - z) / .28 * .005
    const clear = T.MathUtils.smoothstep(Math.abs(x - gutter), .08, .12)
      * T.MathUtils.smoothstep(Math.hypot(x - .27, z + 2.75), .245, .3)
    // More crumbled toward the walls and the near broken edge.
    const rough = Math.min(1, T.MathUtils.smoothstep(Math.abs(x), .35, .8) + T.MathUtils.smoothstep(z, -2, -1.4))
    const edge = glazed(x, z)
    const patch = T.MathUtils.smoothstep(fbm(x * 2.1 + 4, z * 1.4) + rough * .2, .3, .5) * clear * edge
    const bumps = noise(x * 17, z * 17), crumbs = noise(x * 43 + 3, z * 43)
    const humps = T.MathUtils.smoothstep(noise(x * 7 + 11, z * 6), .42, .8)
    // Its lumps sink to nothing toward the edge, so the glaze runs out flush with the paving and not as a lip.
    const full = glazed(x, z, .02, .42)
    const wet = water(x, z) * clear
    // Water stands level, so the grit under a pool hardly breaks its face.
    const lumps = (humps * (.012 + .016 * rough) + bumps * bumps * (.014 + .014 * rough)) * full + crumbs * .006
    const laid = T.MathUtils.smoothstep(Math.max(edge, wet), 0, .12) * clear
    p.setY(i, -.006 + .0075 * laid + patch * (.004 * full + lumps * (1 - .7 * wet)))
    let tone = T.MathUtils.lerp(.72, 1.28, T.MathUtils.smoothstep(fbm(x * 4.3, z * 2.7) * .8 + noise(x * 70, z * 70) * .25, .42, .72))
    // Feet and water have scoured the middle of the road pale; black silt lies along the drain.
    const trodden = 1 - T.MathUtils.smoothstep(Math.abs(x - .16) + (fbm(x * 5, z * 3) - .5) * .35, .18, .6)
    const silt = 1 - T.MathUtils.smoothstep(Math.abs(x - gutter), .09, .2)
    tone *= (1 + trodden * .12) * (1 - silt * .45)
    // Black crumbs of grit trodden into it.
    tone *= 1 - .4 * T.MathUtils.smoothstep(noise(x * 31 + 5, z * 29), .68, .9)
    tone = T.MathUtils.lerp(1, tone, full)
    colour.push(tone, tone, tone)
    wetness.push(wet)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.setAttribute('wetness', new T.Float32BufferAttribute(wetness, 1))
  geo.computeVertexNormals()
  // A plain finish for when the lane is left as it was (?ground=off).
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#5a564b', vertexColors: true, roughness: .5,
    envMap: skySlot(), envMapIntensity: .5 }))
  m.userData.wetGlaze = true
  m.receiveShadow = true
  g.add(m)
}

// The height of the paving under a point of the road, read off the same triangles as it is drawn with.
function slabHeight(pavement: T.Mesh) {
  const { width, height, widthSegments: across, heightSegments: along } = (pavement.geometry as T.PlaneGeometry).parameters
  const p = pavement.geometry.attributes.position, row = across + 1
  return (x: number, z: number) => {
    const s = T.MathUtils.clamp((x - pavement.position.x + width / 2) / width * across, 0, across - 1e-6)
    const t = T.MathUtils.clamp((height / 2 - (pavement.position.z - z)) / height * along, 0, along - 1e-6)
    const i = Math.floor(s), k = Math.floor(t), u = s - i, v = t - k, a = i + row * k
    // The pits are the plane's own Z, which lies upward once it is turned flat.
    return u + v <= 1
      ? p.getZ(a) * (1 - u - v) + p.getZ(a + 1) * u + p.getZ(a + row) * v
      : p.getZ(a + row + 1) * (u + v - 1) + p.getZ(a + row) * (1 - u) + p.getZ(a + 1) * (1 - v)
  }
}

// Lays the glaze on the paving and gives it the paving's own finish, in the same places on the road: its concrete,
// repairs, grime, rain, reflections and baked light run straight across the join, so dry glaze cannot be told from
// slab. Only water tells them apart: it fills the deeper pits level, darkens the concrete, lies flat and throws back
// the sky slot.
export function dressGlaze(shell: T.Object3D, pavement: T.Mesh) {
  const paving = pavement.material as T.MeshStandardMaterial
  const slab = slabHeight(pavement)
  shell.traverse(o => {
    if (!(o instanceof T.Mesh) || !o.userData.wetGlaze) return
    const position = o.geometry.attributes.position, wetness = o.geometry.attributes.wetness
    const uv = new Float32Array(position.count * 2), light = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i), lift = position.getY(i)
      const under = slab(x, z), laid = T.MathUtils.smoothstep(lift, -.006, .0015)
      // Water and silt stand in any pit deeper than a centimetre, up to one level.
      const bed = T.MathUtils.lerp(under, Math.max(under, -.01), laid)
      position.setY(i, bed + lift)
      wetness.setX(i, Math.max(wetness.getX(i), .9 * laid * T.MathUtils.smoothstep(bed - under, .001, .008)))
      // The same mappings as paving() and pavementLight().
      uv.set([(x + 1.5) / 3, (southEdge - z) / 3], i * 2)
      light.set([.5 + x / 3, .5 - z / 14], i * 2)
    }
    o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    o.geometry.setAttribute('uv1', new T.BufferAttribute(light, 2))
    o.geometry.computeVertexNormals()

    const material = cloneFinish(paving)
    material.vertexColors = true
    // It has had its share of the wet lane's tint already, through the paving.
    material.userData.ownWet = true
    const prepare = paving.onBeforeCompile, key = paving.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-wet-glaze'
    material.onBeforeCompile = (shader, renderer) => {
      prepare.call(material, shader, renderer)
      shader.uniforms.slotMap = { value: skySlot() }
      shader.vertexShader = 'attribute float wetness; varying float glazeWet;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n glazeWet = wetness;')
      // Before the lane's grime, so silt and dust still lie dull on the water.
      shader.fragmentShader = 'varying float glazeWet; uniform sampler2D slotMap;\n' + shader.fragmentShader
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          diffuseColor.rgb *= 1. - .52 * glazeWet;
          roughnessFactor = mix(roughnessFactor, .08, glazeWet);`)
        // A film follows the grit; a pool lies level over it.
        .replace('#include <emissivemap_fragment>', `normal = normalize(mix(normal, nonPerturbedNormal, glazeWet * .7));
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), glazeWet * glazeWet * .92));
          #include <emissivemap_fragment>`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          #if defined( RE_IndirectSpecular )
            vec3 thrown = normalize((vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz);
            // The sky slot, a little warmed by the walls it passes between.
            radiance = mix(radiance, texture2D(slotMap, equirectUv(thrown)).rgb * vec3(.66, .62, .55), glazeWet);
          #endif`)
    }
    o.material = material
  })
}

// Dark ribbed sheet cladding the foot of the west wall beside the gutter (P22).
function ribbed(g: T.Group) {
  const geo = new T.PlaneGeometry(2.5, 1.14, 260, 4)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, .02 * T.MathUtils.smoothstep(Math.sin(p.getX(i) * Math.PI * 2 / .13), -.45, .45))
  geo.computeVertexNormals()
  const skin = speckle('#2c2623', ['#15110f', '#46342a', '#302f2b', '#1b1715'], 91, 700)
  skin.repeat.set(3, 1.4)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: skin, roughness: .38, metalness: .4 }))
  m.rotation.y = Math.PI / 2; m.position.set(-.862, .56, -2.55); g.add(m)
  box(g, [-.855, 1.14, -2.55], [.03, .022, 2.52], '#2a2521')
}

export function laneFloor(g: T.Group) {
  const iron = new T.MeshStandardMaterial({ color: '#34342f', roughness: .34, metalness: .75 })
  const slab = new T.MeshStandardMaterial({ color: '#b4b0a4', roughness: .55, flatShading: true,
    bumpMap: grit(19), bumpScale: 1.4,
    map: speckle('#575349', ['#45423a', '#6b6658', '#3f3c34', '#605b4c'], 57, 5000) })

  // Gutter along the lane, left of centre, that never runs quite straight.
  const gutter = g.children.length
  openGutter(g, Array.from({ length: 13 }, (_, i) => [-.2 + .016 * Math.sin(i * 1.3) + i * .005, -1.45 - i * .28] as [number, number]))
  for (const part of g.children.slice(gutter)) tag(part, 'lane-gutter')
  // A length of old supply pipe left lying in the drain.
  tag(scrapPipe(g, [-.19, .021, -1.8], [-.17, .019, -2.6], .017, { sag: .014, seed: 11 }), 'lane-gutter-pipe')

  const cover = g.children.length
  // Round cover with rings of raised studs, rubbed bright on top.
  const worn = new T.MeshStandardMaterial({ color: '#7c7b72', roughness: .26, metalness: .8 })
  const cx = .27, cz = -2.75
  const disc = new T.Mesh(new T.CylinderGeometry(.235, .235, .02, 40), iron)
  disc.position.set(cx, -.002, cz); g.add(disc)
  for (const [radius, tube] of [[.228, .011], [.19, .006]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 44), iron)
    ring.rotation.x = Math.PI / 2; ring.position.set(cx, .01, cz); g.add(ring)
  }
  for (const [radius, n] of [[.155, 18], [.108, 12], [.062, 7], [0, 1]]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2
    const stud = new T.Mesh(new T.SphereGeometry(.016, 8, 5), iron)
    stud.material = worn
    stud.position.set(cx + Math.cos(a) * radius, .007, cz + Math.sin(a) * radius)
    stud.scale.y = .55; g.add(stud)
  }

  for (const part of g.children.slice(cover)) tag(part, 'lane-drain-cover')
  const broken = g.children.length
  const r = random(73)
  const ledge = new T.MeshStandardMaterial({ color: '#b0ab9c', roughness: .34, metalness: .04, bumpMap: grit(29), bumpScale: 2.5,
    map: speckle('#6a655a', ['#47433a', '#857f70', '#35322b'], 67, 2600) })
  // Broken slab heaved up at the near edge and along the walls.
  lump(g, slab, -.62, -1.55, .27, .085, .2, 1.3)
  lump(g, slab, -.35, -1.28, .19, .06, .15, 4.1)
  lump(g, slab, .34, -1.33, .36, .05, .13, 2.2)
  lump(g, slab, .7, -3.2, .15, .075, .34, 5.6)
  lump(g, slab, -.72, -2.3, .13, .05, .26, .4)
  for (let i = 0; i < 70; i++) {
    const x = (r() < .5 ? -1 : 1) * (.45 + r() * .4), z = -1.3 - r() * 3.6, s = .008 + r() * r() * .03
    lump(g, slab, x, z, s, s * .7, s * 1.2, i)
  }

  // A ragged concrete lip where the slab breaks off across the near edge: pieces of unlike size, some close
  // packed and some with a gap between them.
  for (let x = -.14, i = 0; x < .9; i++) {
    const w = .028 + r() * r() * .075
    lump(g, slab, x + w / 2, -1.55 + (r() - .5) * .11, w, .022 + r() * r() * .06, w * (.7 + r() * .7), i * 1.7)
    x += w * (.9 + r() * r() * 1.8)
  }
  // The thick wet ledge the near slab ends in, worn round by feet and water.
  for (let x = -.1, i = 0; x < .95; i++) {
    const w = .07 + r() * .12
    lump(g, ledge, x + w / 2, -1.61 + (r() - .5) * .07, w, .035 + r() * .035, .06 + r() * .05, i * 3.1)
    x += w * (1.25 + r() * .9)
  }
  // Broken render and mortar fallen along the east wall foot, in heaps with bare floor between.
  for (const [z, n] of [[-1.85, 9], [-2.42, 4], [-3.55, 12], [-4.3, 6]]) for (let i = 0; i < n; i++) {
    const s = .009 + r() * r() * (i ? .036 : .06)
    lump(g, slab, .87 + r() * r() * .08 - (i % 4 ? 0 : .06), z + (r() - .5) * (r() + .2) * .32, s, s * (.55 + r() * .5), s * (.8 + r() * .8), z * 7 + i * 1.3)
  }
  // The far end of the gutter chokes under silt and broken mortar, so it does not stop on a sawn line.
  for (let i = 0; i < 26; i++) {
    const s = .01 + r() * r() * (i < 5 ? .05 : .025)
    lump(g, slab, -.14 + (r() - .5) * .17, -4.81 + (r() - .5) * r() * .3, s, s * (i < 5 ? .6 : .9), s * (.8 + r() * .7), 40 + i * 1.7)
    // The first few lie heaped on the lips, the rest are trodden into them.
    g.children[g.children.length - 1].position.y = i < 10 ? .012 : .002
  }
  for (const part of g.children.slice(broken)) tag(part, 'lane-broken-slab')
  about(g, 'lane-wet-grit', () => wetCrust(g))
  about(g, 'lane-ribbed-sheet', () => ribbed(g))
  const stubs = g.children.length

  // A grey pipe end poking out of the broken edge, and a crumpled clear bag.
  scrapPipe(g, [.07, .042, -1.4], [-.12, .02, -1.72], .03, { tone: '#77766e', seed: 21, scaled: true })
  scrapPipe(g, [-.62, .052, -1.3], [-.2, .03, -1.12], .022, { tone: '#6c6e68', sag: .008, seed: 34, scaled: true })
  // Silt and broken mortar banked over their buried ends.
  for (const [x, z, i] of [[-.135, -1.74, 0], [-.63, -1.31, 1]]) {
    lump(g, slab, x, z, .045, .022, .05, 2.7 + i)
    for (let k = 0; k < 9; k++) lump(g, slab, x + (r() - .5) * .14, z + (r() - .5) * .12, .008 + r() * .012, .006 + r() * .008, .008 + r() * .012, k * 1.9 + i)
  }
  for (const part of g.children.slice(stubs)) tag(part, 'lane-pipe-stub')
  const litter = g.children.length
  // It lies on top of the broken edge, which stands about 3 cm here.
  carrierBag(g, [.2, .03, -1.55], { turn: .6 })
  for (const part of g.children.slice(litter)) tag(part, 'lane-plastic-bag')
}
