import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { alleyBMetres, alleyWidth, crossLane, fromPlan, type Plan } from './plan'
import { abreast, laneRuns } from './shops'
import { wallPapers } from './signage'
import type { Parts } from './fittings'

// Boxes merged by material, for surfaces that take a scanned or painted finish at real scale (the finish projects its own UVs).
export class Plain {
  panels: T.BufferGeometry[] = []

  // Reuse the four corners of each lane-facing box side for the atlas.
  // Quads below the first course are split off, leaving no face behind them.
  extension(x: number, z: number, base: number, top: number, length: number, yaw: number, side: number) {
    const geo = new T.BoxGeometry(.8, top - base, length)
    if (!base) {
      const p = geo.attributes.position, first = side > 0 ? 0 : 4
      const panel = new T.PlaneGeometry(length, 3.1)
      panel.rotateY(side * Math.PI / 2).translate(side * .4, 1.55, 0)
      this.panels.push(panel.rotateY(yaw).translate(x, 0, z))
      for (const i of [first + 2, first + 3]) p.setY(i, 3.1 - top / 2)
    }
    this.parts.push(geo.rotateY(yaw).translate(x, (top + base) / 2, z))
  }
  faces(material: T.Material) {
    const mesh = new T.Mesh(mergeGeometries(this.panels), material)
    mesh.name = 'Alley B walls'
    mesh.userData.bakeQuads = 'rows'
    return mesh
  }

  parts: T.BufferGeometry[] = []
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0) {
    const g = new T.BoxGeometry(sx, sy, sz)
    g.rotateY(yaw)
    g.translate(x, y, z)
    this.parts.push(g)
  }
  mesh(material: T.Material) {
    return new T.Mesh(mergeGeometries(this.parts)!, material)
  }
}

export function distToLine(p: Plan, line: Plan[]) {
  let best = 1e9
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1]
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / l2))
    best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - az - t * dz))
  }
  return best
}

export function extensions(plain: { part: Plain }[], soup: Required<Parts>, decals: T.Mesh[], mould: T.Material[], low: boolean) {
  const alley = alleyBMetres, cross = crossLane.map(fromPlan)
  const storey = 2.9, bars = '#4a4a44', rust = '#6b4a35'
  // Residents' extensions close the lane down to its walking width: rough concrete and hollow block, stepped in height,
  // with barred slits and rebar stubs (blue2, study-13). The gaps the traced lots leave are filled up to alleyWidth.
  {
    const lr = random(3131), step = 1.3
    // Soft contact shade where the lane walls meet the floor and under each slab edge, so they do not read as flat cards.
    const shadeCanvas = document.createElement('canvas')
    shadeCanvas.width = 4
    shadeCanvas.height = 64
    const sc = shadeCanvas.getContext('2d')!, fade = sc.createLinearGradient(0, 64, 0, 0)
    fade.addColorStop(0, 'rgba(0,0,0,.62)'); fade.addColorStop(.35, 'rgba(0,0,0,.28)'); fade.addColorStop(1, 'rgba(0,0,0,0)')
    sc.fillStyle = fade; sc.fillRect(0, 0, 4, 64)
    const shade = new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadeCanvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    const under = shade.clone()
    under.map = shade.map!.clone()
    under.map.flipY = false
    under.opacity = .8
    for (const side of [-1, 1]) {
      for (let k = 0; k < alley.length - 1; k++) {
        const [ax, az] = alley[k], [bx, bz] = alley[k + 1]
        const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx
        const yaw = Math.atan2(dx, dz)
        for (let u = 0; u < len; u += step) {
          const px = ax + dx * (u + step / 2), pz = az + dz * (u + step / 2)
          if (pz < 6 || distToLine([px, pz], cross) < 1.7) continue
          const h = storey * (5 + Math.floor(lr() * 9)) + lr() * 1.2
          const o = alleyWidth / 2 + .4 + (lr() - .5) * .06, tone = Math.floor(lr() * plain.length)
          const x = px + nx * side * o, z = pz + nz * side * o
          // In front of a shop the extension only starts above the door, and nothing hangs on it below.
          if (abreast(px + nx * side * alleyWidth / 2, pz + nz * side * alleyWidth / 2, .65)) {
            for (const run of laneRuns(px + nx * side * alleyWidth / 2, pz + nz * side * alleyWidth / 2, dx, dz, step / 2 + .01, nx * side, nz * side)) {
              const mid = (run.from + run.to) / 2, low = run.door ? 3.1 : 0
              plain[tone].part.extension(x + dx * mid, z + dz * mid, low, h, run.to - run.from, yaw, side)
            }
            continue
          }
          plain[tone].part.extension(x, z, 0, h, step + .02, yaw, side)
          // Between the two shops the corridor is wider than the lane line, so wall dressing here would stand in mid-air.
          if (pz < 10.2) continue
          // A course of hollow blocks on a lower patch: darker bands every 0.2 m.
          if (lr() < .5) soup.box('#4d4e4a', px + nx * side * (alleyWidth / 2 + .005), 1 + lr() * 4, pz + nz * side * (alleyWidth / 2 + .005), .02, .2, step * .9, yaw)
          // Mould and damp streaks on the lane face, as on the lot walls they now cover (A showed them, B had lost them).
          // Keep the wall sequence identical across tiers. Low skips only the decal.
          const stain = lr()
          if (stain < .55) {
            const size = Math.min(1 + lr() * 1.6, len - .05), decal = new T.Mesh(new T.PlaneGeometry(size, size * 2), mould[Math.floor(lr() * 3)])
            // Kept within this run of wall and clear of the shop openings, so no stain hangs in mid-air.
            const to = Math.max(size / 2, Math.min(len - size / 2, u + step / 2)) - u - step / 2, mx = px + dx * to, mz = pz + dz * to
            decal.position.set(mx + nx * side * (alleyWidth / 2 - .012), 1.2 + lr() * 2.2, mz + nz * side * (alleyWidth / 2 - .012))
            decal.rotation.y = Math.atan2(-nx * side, -nz * side)
            if ((!low || stain < .25) && !abreast(mx + nx * side * alleyWidth / 2, mz + nz * side * alleyWidth / 2, size / 2)) decals.push(decal)
          }
          {
            const gx = px + nx * side * (alleyWidth / 2 - .006), gz = pz + nz * side * (alleyWidth / 2 - .006), turn = Math.atan2(-nx * side, -nz * side)
            const band = (material: T.Material, y: number, high: number) => {
              const m = new T.Mesh(new T.PlaneGeometry(step, high), material)
              m.position.set(gx, y, gz)
              m.rotation.y = turn
              decals.push(m)
            }
            band(shade, .3, .6)
            for (let q = 1; q < Math.min(h / storey, 4); q++) band(under, q * storey - .28, .42)
          }
          // Meters, conduit and pasted bills break up the bare slabs (study-0, blue5). All sit flat or above head height.
          const kit = random(7700 + k * 37 + Math.round(u * 10) + (side > 0 ? 1 : 0))
          const wallAt = (v: number, out: number): [number, number] => [px + dx * v - nx * side * out + nx * side * alleyWidth / 2, pz + dz * v - nz * side * out + nz * side * alleyWidth / 2]
          if (kit() < .35) {
            const count = 2 + Math.floor(kit() * 3), y = 1.75 + kit() * .35
            for (let m = 0; m < count; m++) {
              const v = (m - (count - 1) / 2) * .24, [mx, mz] = wallAt(v, .035)
              soup.box(['#565a55', '#2c2b28', '#8a8473'][Math.floor(kit() * 3)], mx, y, mz, .07, .26, .19, yaw)
              soup.box('#c9c6b4', ...[wallAt(v, .075)].map(([gx, gz]) => [gx, y + .04, gz] as const)[0], .008, .08, .09, yaw)
              const [cx, cz] = wallAt(v, .02)
              soup.box('#1c1b19', cx, (y + .13 + 2.75) / 2, cz, .014, 2.75 - y - .13, .014, yaw)
            }
          }
          for (const y of [2.72, 2.95]) if (kit() < .7) { const [cx, cz] = wallAt(0, .045); soup.box(y > 2.8 ? '#6d5a48' : '#23221f', cx, y + kit() * .04, cz, .03, .03, step + .02, yaw) }
          if (kit() < .3) wallPapers(decals, { at: (v: number, out: number) => wallAt(v, out + .004), yaw: Math.atan2(-nx * side, -nz * side), L: 3, seed: 9200 + Math.floor(kit() * 9999) })
          // Slab edges at each floor, and a vertical pipe or two (study-0, moma96).
          const face = alleyWidth / 2 - .02
          for (let q = 1; q < Math.min(h / storey, 9); q++) soup.box('#4a4b47', px + nx * side * (face + .0), q * storey + (lr() - .5) * .1, pz + nz * side * (face + .0), .07, .12, step, yaw)
          for (let q = 0; q < 2; q++) if (lr() < .6) {
            const pipe = new T.CylinderGeometry(.035 + lr() * .03, .035 + lr() * .03, h, 6), paintOf = lr() < .5 ? rust : '#7b7d78'
            const x = px + nx * side * (face - .02) + dx * (lr() - .5) * step, z = pz + nz * side * (face - .02) + dz * (lr() - .5) * step
            if (abreast(x, z, .1)) continue
            soup.add(pipe, paintOf, x, h / 2, z, 0)
            // Held by a strap to the wall every metre or so, standing on a concrete foot.
            for (let y = .5; y < Math.min(h, 7); y += 1.15) soup.strap('#2b2520', x + nx * side * .02, y, z + nz * side * .02, .13, .045, .13, yaw)
            soup.strap('#504e46', x, .07, z, .15, .14, .15, yaw)
          }
          for (let q = 1; q < Math.min(h / storey, 8); q++) if (lr() < .55) {
            const y = q * storey + 1.4, ix = px + nx * side * (face - .0), iz = pz + nz * side * (face - .0)
            soup.box('#0d0f10', ix, y, iz, .05, .8, .6, yaw)
            for (const g of [-.2, -.07, .07, .2]) soup.box(bars, px + nx * side * (face - .04) + dx * g, y, pz + nz * side * (face - .04) + dz * g, .02, .8, .02, yaw)
          }
          if (false) {
            const y = storey * (1 + Math.floor(lr() * 5)) + 1.3, ix = px + nx * side * (alleyWidth / 2 - .005), iz = pz + nz * side * (alleyWidth / 2 - .005)
            soup.box('#0d0f10', ix, y, iz, .06, .7, .5, yaw)
            for (const q of [-.15, 0, .15]) soup.box(bars, px + nx * side * (alleyWidth / 2 - .03), y, pz + nz * side * (alleyWidth / 2 - .03) + dz * 0 + dx * q * 0, .02, .7, .02, yaw)
          }
          if (lr() < .25) soup.add(new T.CylinderGeometry(.008, .008, .5 + lr() * .4, 4), rust, px + nx * side * (alleyWidth / 2 - .22) + dx * lr() * .5, h - .1, pz + nz * side * (alleyWidth / 2 - .22) + dz * lr() * .5, 0)
        }
      }
    }
  }
}
