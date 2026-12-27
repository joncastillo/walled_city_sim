// Hung washing: garments modelled in Blender (tools-project/blender/b1/mei-wash.py), dressed in painted prints.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
import { cloth, flower, printed, solid, worn, type Draw } from '../cloth/print'

// The prints of the washing, made like the curtain and blankets: a painted canvas under the shared cotton weave.
// The garments' UVs (tools-project/blender/b1/mei-wash.py) run in units of 30 cm.
const print = (key: string, ground: string, draw?: Draw) => cloth('wash-' + key, 256, 256, (c, r) => {
  c.fillStyle = ground; c.fillRect(0, 0, 256, 256)
  draw?.(c, r)
  worn(c, r, 256, 256, .5)
}, .3)
// Light comes through thin cotton: without a little of its own colour, a garment hung before the lamp goes black.
function lit(material: T.MeshStandardMaterial) {
  // The models carry the shade of their folds and their wear as vertex colours (mei_shade.py); the glow takes it too.
  material.vertexColors = true
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_COLOR
      totalEmissiveRadiance *= vColor.rgb;
      #endif`)
  }
  material.customProgramCacheKey = () => 'wash-shade'
  material.emissive.set('#ffffff')
  material.emissiveMap = material.map
  material.emissiveIntensity = .11
  return material
}
const bars = (c: CanvasRenderingContext2D, across: boolean, every: number, list: [number, number, string][]) => {
  for (let i = 0; i < 256; i += every) for (const [at, wide, color] of list) {
    c.fillStyle = color
    c.fillRect(across ? 0 : i + at, across ? i + at : 0, across ? 256 : wide, across ? wide : 256)
  }
}
// Fine diagonal ribs of drill and twill, about 2.5 mm apart, with the slubs and rubbed patches of worn drill.
const twill = (c: CanvasRenderingContext2D, r: () => number) => {
  c.lineWidth = 1.1
  for (let i = -256; i < 256; i += 4) {
    c.strokeStyle = 'rgba(255,240,214,.17)'; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke()
    c.strokeStyle = 'rgba(12,10,16,.2)'; c.beginPath(); c.moveTo(i + 2, 0); c.lineTo(i + 258, 256); c.stroke()
  }
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(255,244,220,.11)' : 'rgba(20,16,20,.15)'; c.fillRect(r() * 256, r() * 256, 1 + r(), 3 + r() * 9) }
}
const washPrints: Record<string, () => T.MeshStandardMaterial> = {
  stripe: () => print('stripe', '#a9bccb', c => bars(c, false, 16, [[0, 5, '#5d7c9c'], [8, 1, '#e4e2d8']])),
  white: () => print('white', '#d9d3c2', c => { for (const across of [false, true]) bars(c, across, 16, [[0, 2, 'rgba(84,110,140,.45)']]) }),
  floral: () => print('floral', '#9c4f4c', (c, r) => {
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) flower(c, x * 64 + 18 + (y % 2) * 30 + r() * 6, y * 64 + 28 + r() * 6, 9, (x + y) % 3 ? '#e6cdb0' : '#d99a6c', '#5d6b3c')
  }),
  // Terry: rows of little loops, each lit on one side and shaded on the other, and the grey of much use.
  towel: () => print('towel', '#d5ccb4', (c, r) => {
    for (let y = 0; y < 256; y += 4) for (let x = (y % 8) / 4; x < 256; x += 4) {
      const px = x + r() * 2, py = y + r() * 2
      c.fillStyle = 'rgba(96,80,56,.34)'; c.beginPath(); c.arc(px + .8, py + 1, 1.5, 0, Math.PI * 2); c.fill()
      c.fillStyle = `rgba(255,250,232,${.3 + r() * .5})`; c.beginPath(); c.arc(px, py, 1.3, 0, Math.PI * 2); c.fill()
    }
  }),
  // The greeting every Hong Kong towel of the time carried (inferred for this one): red weave, clear between strokes.
  towelword: () => {
    const m = printed('wash-towelword', 512, 128, (c, r) => {
      c.fillStyle = '#a3322a'
      c.font = 'bold 104px "Microsoft JhengHei", "Noto Serif CJK TC", serif'
      c.textAlign = 'center'; c.textBaseline = 'middle'
      for (const [i, word] of [...'\u795d\u541b\u65e9\u5b89'].entries()) c.fillText(word, 64 + i * 128, 68)
      // Threads worn out of the letters by many washes.
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 900; i++) c.fillRect(r() * 512, r() * 128, 2 + r() * 3, 2)
    }, .95)
    m.alphaTest = .5
    return m
  },
  towelstripe: () => print('towelstripe', '#a5503c', c => bars(c, true, 16, [[0, 3, '#d9c7a4']])),
  towelband: () => print('towelband', '#a5503c'),
  navy: () => print('navy', '#36466a', twill),
  khaki: () => print('khaki', '#98855c', twill),
  // Slubbed green cotton: uneven woven bands, and streaks where the yarn took the dye thickly.
  green: () => print('green', '#6c876f', (c, r) => {
    for (let x = 0; x < 256; x += 2) { c.fillStyle = r() < .5 ? `rgba(214,222,190,${r() * .09})` : `rgba(20,40,30,${r() * .1})`; c.fillRect(x, 0, 2, 256) }
    bars(c, true, 22, [[0, 2, 'rgba(232,226,196,.46)'], [4, 1, 'rgba(232,226,196,.25)'], [13, 1, 'rgba(34,58,48,.42)']])
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(228,232,208,.2)' : 'rgba(24,44,34,.2)'; c.fillRect(r() * 256, r() * 256, 4 + r() * 16, 1) }
  }),
  plaid: () => print('plaid', '#85362f', (c, r) => {
    for (const across of [false, true]) bars(c, across, 64, [[0, 22, 'rgba(34,40,62,.55)'], [30, 3, 'rgba(232,214,170,.75)'], [40, 8, 'rgba(36,66,48,.5)']])
    twill(c, r)
  }),
  red: () => print('red', '#a45347', c => bars(c, true, 128, [[20, 8, '#e1cd9a'], [36, 3, '#e1cd9a']])),
  blue: () => print('blue', '#5e8991', c => bars(c, true, 128, [[20, 8, '#cfd6c4'], [36, 3, '#cfd6c4']])),
  collar: () => print('collar', '#d4cbb4'),
  // A little of its own colour, as lit() gives the cloth round it, or it reads as a black hole.
  pen: () => { const m = solid('#2d4f9e', .35); m.emissive.copy(m.color).multiplyScalar(.14); return m },
  button: () => { const m = solid('#b0a58a', .6); m.emissive.copy(m.color).multiplyScalar(.14); return m },
}
// Garments modelled in Blender, dressed in those prints. False where the parts are not loaded.
export function washing(g: T.Group, name: string) {
  if (!b1Part(g, name)) return false
  g.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const key = /^sw-mg-([a-z]+)/.exec((o.material as T.Material).name)?.[1]
    if (key) o.material = key === 'button' || key === 'pen' ? washPrints[key]() : lit(washPrints[key]())
    // Thin cloth shadows itself in black bands; like the curtain, it takes and casts none.
    o.castShadow = o.receiveShadow = false
  })
  return true
}
