import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A moving-coil test meter with its probes, the rag over the front edge and the switch board on the wall.
export function benchExtras(g: T.Group) {
  meter(g, 3.985, .846, -4.76)
  rag(g, 2.36, -4.633)
  switchBoard(g, 4.66, 1.07, -5.318)
}

function meter(g: T.Group, x: number, y: number, z: number) {
  const m = new T.Group()
  box(m, [0, .02, 0], [.105, .04, .14], '#1c1b19')
  const map = canvasMap(256, 180, c => {
    c.fillStyle = '#ddd4b4'
    c.fillRect(0, 0, 256, 180)
    c.strokeStyle = '#221d14'
    for (const [radius, step] of [[140, .055], [112, .11], [86, .22]]) {
      c.lineWidth = 2
      c.beginPath(); c.arc(128, 188, radius, Math.PI * 1.27, Math.PI * 1.73); c.stroke()
      for (let a = Math.PI * 1.27; a <= Math.PI * 1.731; a += step) {
        c.beginPath(); c.moveTo(128 + Math.cos(a) * radius, 188 + Math.sin(a) * radius)
        c.lineTo(128 + Math.cos(a) * (radius + 11), 188 + Math.sin(a) * (radius + 11)); c.stroke()
      }
    }
    c.strokeStyle = '#9a2a1a'
    c.lineWidth = 3
    c.beginPath(); c.moveTo(128, 186); c.lineTo(70, 50); c.stroke()
  })
  const face = new T.Mesh(new T.PlaneGeometry(.085, .06).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, roughness: .1 }))
  face.position.set(0, .0406, -.03)
  m.add(face)
  rod(m, [0, .04, .032], [0, .052, .032], .021, '#35322c', 20)
  box(m, [0, .0525, .022], [.003, .0012, .02], '#ddd4b4')
  for (const [s, tone] of [[-1, '#171614'], [1, '#a32a1e']] as const) rod(m, [s * .036, .04, .052], [s * .036, .046, .052], .0065, tone, 12)
  m.position.set(x, y, z)
  m.rotation.y = .28
  g.add(m)
  for (const [s, tone, end] of [[-1, '#171614', -.02], [1, '#a32a1e', .05]] as const) {
    wire(g, [[x + s * .04, y + .046, z + .04], [x + s * .07, y + .004, z + .085], [x + s * .02 - .1, y + .003, z + .06 + end], [x - .16, y + .006, z + .02 + end]], .0024, tone)
    rod(g, [x - .16, y + .006, z + .02 + end], [x - .22, y + .006, z + end], .0055, tone, 10)
    rod(g, [x - .22, y + .006, z + end], [x - .25, y + .006, z - .01 + end], .0012, '#c3c5bd', 6)
  }
}

// A grey wiping rag, part on the top and part hanging, its folds running down.
function rag(g: T.Group, x: number, edge: number) {
  const r = random(761), geo = new T.PlaneGeometry(.16, .27, 16, 24), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), t = .5 - at.getY(i) / .27
    const along = t * .27 - .09, hang = Math.max(0, along)
    const fold = Math.sin(u * 95 + Math.sin(t * 7) * 2) * (.004 + hang * .045)
    at.setXYZ(i, x + u * (1 - hang * .9), .8495 - hang + (along < 0 ? Math.abs(fold) : 0) + r() * .0016,
      edge + Math.min(0, along) + (along > 0 ? .011 + fold : 0))
  }
  geo.computeVertexNormals()
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#77725f'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = i % 6 ? '#79736844' : '#a29c8e44'; c.fillRect(i, 0, 1.5, 128); c.fillRect(0, i, 128, 1.5) }
    // Smeared grease and flux, soft edged and drawn out along the weave.
    for (let i = 0; i < 46; i++) {
      const bx = r() * 128, by = r() * 128, wide = 6 + r() * 26, blot = c.createRadialGradient(bx, by, 0, bx, by, wide)
      blot.addColorStop(0, `rgba(36,27,16,${.08 + r() * .2})`)
      blot.addColorStop(1, 'rgba(36,27,16,0)')
      c.fillStyle = blot
      c.fillRect(bx - wide, by - wide, wide * 2, wide * 2)
    }
  })
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide })))
}

// Porcelain sockets, switches and a red pilot lamp on a varnished board, plugs doubled up as they were.
function switchBoard(g: T.Group, x: number, y: number, z: number) {
  box(g, [x, y, z], [.15, .22, .016], '#5a3c24')
  for (const [dx, dy] of [[-.035, .055], [.035, .055], [-.035, -.01], [.035, -.01]]) {
    rod(g, [x + dx, y + dy, z + .008], [x + dx, y + dy, z + .022], .024, '#d8d2bf', 20)
    for (const s of [-.008, .008]) box(g, [x + dx + s, y + dy, z + .0225], [.0035, .01, .001], '#2a251c')
  }
  for (const [dx, up] of [[-.038, 1], [0, -1]]) {
    box(g, [x + dx, y - .072, z + .016], [.026, .042, .016], '#1b1917')
    box(g, [x + dx, y - .072 + up * .006, z + .027], [.008, .018, .008], '#d8d2bf')
  }
  rod(g, [x + .045, y - .072, z + .008], [x + .045, y - .072, z + .022], .009, new T.MeshBasicMaterial({ color: '#d2452c', userData: { lamp: true } }), 12)
  rod(g, [x - .035, y + .055, z + .02], [x - .035, y + .055, z + .05], .018, '#2a2724', 16)
  wire(g, [[x - .035, y + .055, z + .05], [x - .05, y + .02, z + .06], [x - .06, y - .1, z + .03], [x - .05, y - .17, z + .012]], .004, '#1b1815')
  wire(g, [[x + .035, y - .01, z + .02], [x + .06, y - .09, z + .04], [x + .02, y - .19, z + .02], [x - .08, y - .215, z + .02]], .004, '#7a2a1c')
  for (const [dx, dy] of [[-.062, .096], [.062, .096], [-.062, -.096], [.062, -.096]]) rod(g, [x + dx, y + dy, z + .008], [x + dx, y + dy, z + .011], .0055, '#8a7a52', 8)
}
