// The sharpest movements in the altar and brush bench people's loops, to find pops and snaps: the most each hand,
// finger root, head and knee moves or turns between two frames (30 a second), and when.
// With --things, the same for everything they hold or set down (by its place among their parts).
// node tools-project/motion/rooms-jumps.mjs who... [--seconds 42.2]
import { stage } from './open.mjs'

const args = process.argv.slice(2), things = args.includes('--things') && args.splice(args.indexOf('--things'), 1).length > 0, at = args.indexOf('--seconds'), seconds = at < 0 ? 43 : +args.splice(at, 2)[1]
const { page, close, errors } = await stage('', 'rooms-stage.html')
try {
  for (const who of args) console.log(who, await page.evaluate(([who, seconds, things]) => {
    const o = window.stage.people[who], bones = {}
    o.traverse(b => { if (b.isBone) bones[b.name] = b })
    const names = ['handL', 'handR', 'gripL', 'gripR', 'head', 'kneeL'], last = {}, worst = {}
    for (let n = 0; n <= seconds * 30; n++) {
      const t = 1000 + n / 30
      window.stage.shot(t, who, 'body')
      // What they hold or set down: everything beside the body itself, while it shows.
      if (things) o.children.forEach((part, i) => {
        const bit = part.geometry?.type === 'BoxGeometry' && part.geometry.parameters.depth === .022
        if (i === 0 || bit || part.isInstancedMesh) return
        const p = part.getWorldPosition(part.position.clone()), name = 'part' + i
        if (part.visible && last[name]) {
          const move = p.distanceTo(last[name]) * 1000, w = worst[name] ??= { mm: 0, mmAt: 0, deg: 0, degAt: 0 }
          if (move > w.mm) w.mm = move, w.mmAt = n / 30
        }
        last[name] = part.visible ? p : null
      })
      for (const name of names) {
        const e = bones[name].matrixWorld.elements, p = [e[12], e[13], e[14]], q = bones[name].quaternion.toArray()
        if (n > 1) {
          const move = Math.hypot(p[0] - last[name].p[0], p[1] - last[name].p[1], p[2] - last[name].p[2]) * 1000
          const turn = 2 * Math.acos(Math.min(1, Math.abs(q.reduce((s, v, i) => s + v * last[name].q[i], 0)))) * 180 / Math.PI
          const w = worst[name] ??= { mm: 0, mmAt: 0, deg: 0, degAt: 0 }
          if (move > w.mm) w.mm = move, w.mmAt = n / 30
          if (turn > w.deg) w.deg = turn, w.degAt = n / 30
        }
        last[name] = { p, q }
      }
    }
    return [...names, ...Object.keys(worst).filter(n => n.startsWith('part'))].map(n => n + ' ' + worst[n].mm.toFixed(0) + 'mm@' + worst[n].mmAt.toFixed(1) + ' ' + worst[n].deg.toFixed(0) + 'deg@' + worst[n].degAt.toFixed(1)).join(', ')
  }, [who, seconds, things]))
  if (errors.length) console.log(errors.slice(0, 5))
} finally {
  await close()
}
