import * as T from 'three'
import { box, rod, wire, random, type XYZ } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'
import { torn } from './standpipe-scraps'

// study-14, across the top: the deep rendered beam over the gate with its set-back underside, a conduit clipped
// along its face, and the broken end wrapped in peeling tape and rag. Screen right is -x. Depth is inferred.
const left = 1.12, right = -.88, low = 2.52, face = .66

// Damp under the broken conduit, soot along the foot, runs from the slab and patches of newer render.
function stains(c: CanvasRenderingContext2D) {
  const r = random(1411), { width: W, height: H } = c.canvas
  const blot = (x: number, y: number, size: number, rgb: string, alpha: number, stretch = 1) => {
    c.save(); c.translate(x, y); c.scale(1, stretch)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, size)
    g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
    c.fillStyle = g; c.fillRect(-size, -size, size * 2, size * 2); c.restore()
  }
  for (let i = 0; i < 70; i++) blot(r() * W, r() * H, 20 + r() * 70, i % 3 ? '66,54,40' : '214,204,182', .34, .4 + r())
  for (let i = 0; i < 40; i++) blot(r() * W, H - r() * r() * 60, 20 + r() * 50, '36,28,18', .55, .5)
  // The broken end of the conduit has wept down the face (screen right of centre).
  for (let i = 0; i < 34; i++) blot(W * (.66 + (r() - .5) * .22), H * (.34 + r() * r() * .6), 10 + r() * 32, '44,30,16', .55, 1 + r() * 1.5)
  for (let i = 0; i < 26; i++) {
    const x = r() * W, long = 30 + r() * 170
    const g = c.createLinearGradient(0, 0, 0, long)
    g.addColorStop(0, 'rgba(50,38,24,.6)'); g.addColorStop(1, 'rgba(50,38,24,0)')
    c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 8, long)
  }
  // A patch of newer render with a hard edge, and cracks.
  c.fillStyle = 'rgba(190,184,166,.8)'
  c.beginPath()
  for (const [x, y] of [[.08, .3], [.19, .24], [.27, .42], [.25, .78], [.13, .72], [.07, .55]]) c.lineTo(x * W + r() * 8, y * H + r() * 8)
  c.fill()
  c.strokeStyle = 'rgba(48,36,24,.7)'; c.lineWidth = 1.4
  for (const [x, y] of [[.43, .05], [.86, .5]]) {
    c.beginPath()
    for (let i = 0; i < 11; i++) c.lineTo(x * W + i * 5 + (r() - .5) * 9, y * H + i * 16)
    c.stroke()
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 3 ? `rgba(60,46,34,${r() * .4})` : `rgba(236,224,206,${r() * .3})`
    c.fillRect(r() * W, r() * H, .6 + r() * r() * 3, .6 + r() * r() * 3)
  }
}

export function standpipeBeam(g: T.Group) {
  const from = g.children.length
  const render = wallFinish('cement', 89, '#8b8a7d', 1.25), soffit = wallFinish('cement', 93, '#8b826f', 1.1)
  const middle = (left + right) / 2, wide = left - right
  box(g, [middle, (low + 3.012) / 2, (face + .9) / 2], [wide, 3.012 - low, .9 - face], render)
  box(g, [middle, 2.484, .83], [wide - .08, .09, .13], soffit)
  const skin = new T.Mesh(new T.PlaneGeometry(wide - .006, 2.994 - low), new T.MeshStandardMaterial({
    map: canvasMap(1024, 256, stains), transparent: true, depthWrite: false, roughness: .95 }))
  skin.position.set(middle, (low + 2.994) / 2, face - .002)
  skin.rotation.y = Math.PI
  g.add(skin)
  for (const part of g.children.slice(from)) tag(part, 'lane-standpipe-wall')

  const services = g.children.length
  const galv = aged('#7d8276'), iron = aged('#4a3b2a'), z = face - .03
  const heightAt = (x: number) => 2.82 + (x + .1) * .055
  rod(g, [left + .01, heightAt(left), z], [-.1, heightAt(-.1), z], .02, galv, 14)
  for (const x of [.98, .5, .06]) {
    box(g, [x, heightAt(x), z - .002], [.022, .062, .05], iron)
    for (const dy of [-.042, .042]) box(g, [x, heightAt(x) + dy, face - .006], [.022, .024, .012], iron)
  }
  // The broken end: a bent stub, rusty clips and the wrapping coming away from it.
  const stub: XYZ[] = [[-.1, 2.82, z], [-.34, 2.806, z - .012], [-.52, 2.83, z - .016], [-.7, 2.79, z - .004]]
  for (let i = 1; i < stub.length; i++) rod(g, stub[i - 1], stub[i], .016, aged('#6b5a48'), 10)
  const tape = new T.MeshStandardMaterial({ color: '#b4b1a4', roughness: .6, side: T.DoubleSide })
  const r = random(1412)
  for (let i = 0; i < 15; i++) {
    const x = -.13 - i * .036, turn = new T.Mesh(new T.CylinderGeometry(.027 + r() * .016, .025 + r() * .012, .04, 9, 1, true), tape)
    turn.position.set(x, 2.81 + (r() - .5) * .014 + (i > 10 ? (i - 10) * .002 : 0), z - .016)
    turn.rotation.set((r() - .5) * .5, 0, Math.PI / 2 + (r() - .5) * .6)
    g.add(turn)
  }
  for (const [x, y, w, h, seed, lean] of [[-.2, 2.8, .07, .17, 93, .25], [-.33, 2.79, .1, .11, 94, -.3], [-.5, 2.8, .05, .24, 95, .1], [-.6, 2.82, .08, .09, 96, -.5]] as const) {
    const flap = torn(w, h, seed, tape)
    flap.position.set(x, y, z - .062)
    flap.rotation.z = lean
    g.add(flap)
  }
  for (const x of [-.16, -.62]) box(g, [x, 2.82, face - .012], [.03, .09, .02], aged('#6a3f26'))
  // Wire twisted round it and trailing off.
  wire(g, [[-.42, 2.82, z - .066], [-.47, 2.72, z - .05], [-.44, 2.62, z - .03], [-.5, 2.53, z - .02]], .003, '#2a2723')
  for (const part of g.children.slice(services)) tag(part, 'pipe')
}
