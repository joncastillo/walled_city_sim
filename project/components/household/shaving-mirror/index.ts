import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { rod, wire, random } from '../../../../engine/objects'
import { reflectThrough } from '../../../../engine/batch-visibility'
import { lightGraphics, tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { shopReflection } from '../../../materials/shop-reflection'

// A small shaving glass in a pressed tin frame, hung on a nail by a loop of wire. The wall is at z = 0, the room is
// towards +z and the origin is the middle of the glass. Sizes are inferred.
const wide = .128, tall = .19

// Where the silver has failed (red) and where soap has splashed and dried (green). Read as data, not as colour.
let filmMap: T.Texture | undefined
function film() {
  if (filmMap) return filmMap
  filmMap = canvasMap(256, 384, c => {
    const r = random(19)
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 384)
    c.globalCompositeOperation = 'lighter'
    const dot = (x: number, y: number, far: number, colour: string) => {
      c.fillStyle = colour; c.beginPath(); c.arc(x, y, far, 0, 7); c.fill()
    }
    // Black creeps in from the edges, worst along the foot where water sits in the frame.
    for (let i = 0; i < 900; i++) {
      const edge = r(), deep = r() * r() * r()
      const x = edge < .2 ? deep * 40 : edge < .4 ? 256 - deep * 40 : r() * 256
      const y = edge < .4 ? r() * 384 : edge < .5 ? deep * 30 : 384 - deep * 74
      dot(x, y, .6 + r() * r() * 6, `rgba(255,0,0,${.2 + r() * .6})`)
    }
    for (let i = 0; i < 60; i++) dot(r() * 256, r() * 384, .5 + r() * 1.4, 'rgba(255,0,0,.7)')
    for (let i = 0; i < 260; i++) dot(r() * 256, 384 - r() * r() * 250, .6 + r() * r() * 3.5, `rgba(0,255,0,${.1 + r() * .35})`)
  })
  filmMap.colorSpace = T.NoColorSpace
  return filmMap
}

// The silvering seen when no live reflection is drawn: a dull, even sheet that picks up the room's lamp and doorway.
let silver: T.Material | undefined
function backing() {
  return silver ??= new T.MeshStandardMaterial({ metalness: .9, roughness: .12, envMap: shopReflection(), envMapIntensity: 1.4,
    map: canvasMap(256, 384, c => {
      c.fillStyle = '#9ca6a2'; c.fillRect(0, 0, 256, 384)
      const spots = film().image as HTMLCanvasElement, mask = document.createElement('canvas')
      mask.width = 256; mask.height = 384
      const m = mask.getContext('2d')!
      m.drawImage(spots, 0, 0, 256, 384)
      const pixels = m.getImageData(0, 0, 256, 384), d = pixels.data
      for (let i = 0; i < d.length; i += 4) {
        const lost = d[i] / 255, soap = d[i + 1] / 255
        d[i + 3] = Math.round(Math.min(1, lost + soap * .5) * 255)
        const pale = soap > lost
        d[i] = pale ? 196 : 30; d[i + 1] = pale ? 194 : 26; d[i + 2] = pale ? 178 : 18
      }
      m.putImageData(pixels, 0, 0)
      c.drawImage(mask, 0, 0)
    }) })
}

// Old tin: grey plate gone brown at the lower corners, where the wet collects.
let plate: T.Material | undefined
function tin() {
  return plate ??= new T.MeshStandardMaterial({ metalness: .6, roughness: .46, map: canvasMap(256, 384, c => {
    const r = random(211)
    c.fillStyle = '#8a887c'; c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .5 ? 'rgba(60,54,40,.25)' : 'rgba(200,198,180,.2)'
      c.fillRect(r() * 256, r() * 384, 1 + r() * 2, 1 + r() * 6)
    }
    for (let i = 0; i < 520; i++) {
      const x = r() < .5 ? r() * r() * 110 : 256 - r() * r() * 110, y = 384 - r() * r() * 130
      c.fillStyle = `rgba(${92 + r() * 40 | 0},${48 + r() * 22 | 0},18,${.2 + r() * .5})`
      c.beginPath(); c.arc(x, i % 9 ? y : r() * 384, .6 + r() * r() * 6, 0, 7); c.fill()
    }
  }) })
}

let rim: T.BufferGeometry | undefined
function frame() {
  if (rim) return rim
  const path = <P extends T.Path>(p: P, w: number, h: number, round: number) => {
    const x = w / 2, y = h / 2
    p.moveTo(-x + round, -y)
    p.lineTo(x - round, -y); p.quadraticCurveTo(x, -y, x, -y + round)
    p.lineTo(x, y - round); p.quadraticCurveTo(x, y, x - round, y)
    p.lineTo(-x + round, y); p.quadraticCurveTo(-x, y, -x, y - round)
    p.lineTo(-x, -y + round); p.quadraticCurveTo(-x, -y, -x + round, -y)
    return p
  }
  const outer = path(new T.Shape(), wide + .016, tall + .018, .012)
  outer.holes.push(path(new T.Path(), wide - .002, tall - .002, .005))
  rim = new T.ExtrudeGeometry(outer, { depth: .004, bevelThickness: .0025, bevelSize: .0025, bevelSegments: 3, curveSegments: 6 })
  rim.translate(0, 0, .0075)
  const at = rim.attributes.position, uv = rim.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / (wide + .022) + .5, at.getY(i) / (tall + .024) + .5)
  return rim
}

// Only one glass keeps its reflection picture on the card at a time.
let held: T.WebGLRenderTarget | undefined

function reflection() {
  const pane = new T.PlaneGeometry(wide, tall)
  pane.computeBoundingBox()
  pane.userData.live = true
  const glass = new Reflector(pane, { color: 0xffffff, textureWidth: 1, textureHeight: 1, multisample: 2, clipBias: .001 })
  // Static batching would drop the render callback.
  glass.userData.live = true
  glass.layers.set(1)
  glass.name = 'Shaving glass reflection'
  reflectThrough(glass)
  const shader = glass.material as T.ShaderMaterial
  shader.uniforms.film = { value: film() }
  shader.vertexShader = 'varying vec2 surfaceUv;\n' + shader.vertexShader.replace(
    'vUv = textureMatrix', 'surfaceUv = uv; vUv = textureMatrix')
  shader.fragmentShader = 'uniform sampler2D film; varying vec2 surfaceUv;\n' + shader.fragmentShader.replace(
    'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', `
      vec2 worn = texture2D(film, surfaceUv).rg;
      vec3 seen = base.rgb * vec3(.76, .81, .78) + .006;
      seen = mix(seen, vec3(.012, .01, .006), smoothstep(.15, .75, worn.r));
      gl_FragColor = vec4(mix(seen, vec3(.3, .29, .24), worn.g * .45), 1.0);
    `)
  const reflect = glass.onBeforeRender.bind(glass)
  const eye = new T.Vector3(), target = glass.getRenderTarget()
  glass.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    glass.worldToLocal(camera.getWorldPosition(eye))
    // Near enough to read, in front, and on this storey.
    const active = eye.z > 0 && Math.abs(eye.y) < 1.1 && eye.lengthSq() < 4.8
    material.colorWrite = material.depthWrite = active
    if (!active) {
      if (held === target) { target.dispose(); held = undefined }
      return
    }
    if (held && held !== target) held.dispose()
    held = target
    const canvas = renderer.domElement
    const scale = Math.min(1, (tier === 'high' ? 1600 : 1280) / Math.max(canvas.width, canvas.height))
    target.setSize(Math.max(1, Math.round(canvas.width * scale)), Math.max(1, Math.round(canvas.height * scale)))
    reflect(renderer, scene, camera, geometry, material, group)
  }
  return glass
}

export function shavingMirror() {
  const g = new T.Group()
  const add = (geo: T.BufferGeometry, material: T.Material, z: number) => {
    const m = new T.Mesh(geo, material)
    m.position.z = z
    m.receiveShadow = true
    g.add(m)
    return m
  }
  add(new T.BoxGeometry(wide + .008, tall + .008, .007), new T.MeshStandardMaterial({ color: '#4f4a3c', roughness: .85 }), .0045)
  add(new T.PlaneGeometry(wide, tall), backing(), .0086)
  // Phones keep the dull silver.
  if (!lightGraphics && tier !== 'low') {
    const glass = reflection()
    glass.position.z = .0092
    g.add(glass)
  }
  add(frame(), tin(), 0)
  const top = tall / 2 + .009
  wire(g, [[-.04, top - .006, .007], [-.02, top + .024, .006], [0, top + .046, .009], [.02, top + .024, .006], [.04, top - .006, .007]], .0011, '#8a877c')
  rod(g, [0, top + .044, 0], [0, top + .048, .015], .0028, '#4a3a2a', 6)
  const knob = add(new T.SphereGeometry(.0065, 10, 8), new T.MeshStandardMaterial({ color: '#bdb49c', roughness: .3 }), .017)
  knob.position.y = top + .0485
  return g
}
