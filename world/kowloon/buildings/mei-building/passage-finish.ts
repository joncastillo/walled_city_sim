// The 1 / F passage from the stair door to the two homes: a trodden tile floor, a painted dado, the conduit and
// wiring run overhead, the meters and their fuse cutouts, pasted bills and what is left standing in a corner.
// No photo shows this passage; all of it is inferred from other stairs of the city (P38, U15).
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { scan } from '../../../../materials/scans'
import overdue from '../../../../components/signs/clinic-bills/overdue.webp'

// The passage's inner faces on 1 / F.
const west = -4.94, east = -1.6, north = -2.03, south = -.53

function tileMap() {
  // 3.34 m by 1.5 m of 100 mm cement tiles, speckled, trodden pale down the middle and black at the edges.
  return canvasMap(1336, 600, c => {
    const r = random(4127)
    for (let i = 0; i < 34; i++) for (let j = 0; j < 15; j++) {
      const broken = r() < .025, red = (i + j) % 2 === 0
      const base = broken ? [96, 90, 78] : red ? [112, 70, 56] : [132, 124, 102], k = .82 + r() * .3
      c.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`
      c.fillRect(i * 40 + 1, j * 40 + 1, 38, 38)
      if (!broken && r() < .14) {
        c.strokeStyle = 'rgba(25,18,12,.75)'
        c.lineWidth = 1.5
        c.beginPath()
        c.moveTo(i * 40 + r() * 40, j * 40 + 1)
        c.lineTo(i * 40 + 10 + r() * 20, j * 40 + 14 + r() * 12)
        c.lineTo(i * 40 + r() * 40, j * 40 + 39)
        c.stroke()
      }
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = r() < .3 ? `rgba(225,215,190,${r() * .3})` : `rgba(28,20,12,${r() * .5})`
      c.fillRect(r() * 1336, r() * 600, 1 + r() * 3, 1 + r() * 3)
    }
    for (const [y, way] of [[0, 1], [600, -1]]) {
      const grime = c.createLinearGradient(0, y, 0, y + way * 130)
      grime.addColorStop(0, 'rgba(20,14,8,.85)')
      grime.addColorStop(1, 'rgba(20,14,8,0)')
      c.fillStyle = grime
      c.fillRect(0, Math.min(y, y + way * 130), 1336, 130)
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 1336, y = r() * 600, size = 12 + r() * 60, stain = c.createRadialGradient(x, y, 0, x, y, size)
      stain.addColorStop(0, `rgba(30,22,12,${.15 + r() * .35})`)
      stain.addColorStop(1, 'rgba(30,22,12,0)')
      c.fillStyle = stain
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
}

// 2 m of green gloss dado, .88 high: knocked through to the render low down, hand-darkened at the top.
function dadoMap() {
  return canvasMap(1024, 450, c => {
    const r = random(911)
    c.fillStyle = '#53685a'
    c.fillRect(0, 0, 1024, 450)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? `rgba(150,170,140,${r() * .09})` : `rgba(16,28,20,${r() * .13})`
      c.beginPath()
      c.ellipse(r() * 1024, r() * 450, 1 + r() * r() * 9, 2 + r() * r() * 16, r() - .5, 0, 7)
      c.fill()
    }
    const flake = (x: number, y: number, size: number) => {
      const points = Array.from({ length: 11 }, (_, i) => {
        const a = i / 11 * 7, far = size * (.4 + r())
        return [x + Math.cos(a) * far, y + Math.sin(a) * far * .7]
      })
      const shape = (dx: number, dy: number, fill: string) => {
        c.fillStyle = fill
        c.beginPath()
        for (const [px, py] of points) c.lineTo(px + dx, py + dy)
        c.fill()
      }
      shape(-2, -2, '#8fa08c')
      shape(0, 0, r() < .5 ? '#8d8474' : '#b0a890')
    }
    for (let i = 0; i < 70; i++) flake(r() * 1024, 450 - r() * r() * 190, 3 + r() * r() * 26)
    for (let i = 0; i < 14; i++) flake(r() * 1024, r() * 450, 3 + r() * 12)
    const foot = c.createLinearGradient(0, 450, 0, 260)
    foot.addColorStop(0, 'rgba(24,16,8,.8)')
    foot.addColorStop(1, 'rgba(24,16,8,0)')
    c.fillStyle = foot
    c.fillRect(0, 260, 1024, 190)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() < .6 ? `rgba(210,205,185,${r() * .4})` : `rgba(20,16,10,${r() * .6})`
      c.lineWidth = .5 + r() * 2
      const x = r() * 1024, y = 90 + r() * 330
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 70, y + (r() - .5) * 14)
      c.stroke()
    }
  })
}

// The meter's face: an enamel plate with the counting drums, the wheel's slot and the company's plate.
function meterMap(seed: number) {
  return canvasMap(256, 320, c => {
    const r = random(seed)
    c.fillStyle = '#1f1d1a'
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#c9c2a6'
    c.fillRect(24, 34, 208, 190)
    c.fillStyle = '#20180f'
    c.font = 'bold 22px sans-serif'
    c.textAlign = 'center'
    c.fillText('中華電力', 128, 66)
    c.font = '15px sans-serif'
    c.fillText('kWh  220V  10A', 128, 92)
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i === 4 ? '#8c2a1c' : '#14110d'
      c.fillRect(48 + i * 33, 106, 28, 40)
      c.fillStyle = '#eee8d2'
      c.font = 'bold 27px monospace'
      c.fillText(String(Math.floor(r() * 10)), 62 + i * 33, 136)
    }
    c.fillStyle = '#14110d'
    c.fillRect(52, 176, 152, 12)
    c.fillStyle = '#b9bcb4'
    c.fillRect(56, 179, 144, 6)
    c.fillStyle = '#a3241a'
    c.fillRect(70 + r() * 90, 179, 10, 6)
    c.fillStyle = '#20180f'
    c.font = '13px sans-serif'
    c.fillText('No. ' + Math.floor(10000 + r() * 89999), 128, 212)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(80,60,30,${r() * .28})`
      c.fillRect(r() * 256, r() * 320, 1 + r() * 4, 1 + r() * 4)
    }
    c.fillStyle = '#d8d2bc'
    c.fillRect(70, 246, 116, 40)
    c.fillStyle = '#6a2014'
    c.font = 'bold 22px sans-serif'
    c.fillText(['1樓 前座', '1樓 後座', '梯燈'][seed % 3], 128, 274)
  })
}

export function passageSurfaces(parent: T.Object3D, floor: number, ceiling: number) {
  const r = random(377)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const paint = (map: T.Texture, color = '#ffffff', roughness = .85, metalness = 0) => new T.MeshStandardMaterial({ map, color, roughness, metalness })
  const tiles = paint(tileMap(), '#a49c8c', .62)
  add(new T.PlaneGeometry(east - west, south - north).rotateX(-Math.PI / 2), tiles, (west + east) / 2, floor + .004, (north + south) / 2)

  const rust = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#9a9284', roughness: .6, metalness: .5 })
  const wood = new T.MeshStandardMaterial({ ...scan('wood_table_001'), color: '#c9a988', roughness: .75 })
  const green = dadoMap()
  const dado = paint(green, '#ffffff', .48)
  const rail = paint(green, '#8a9a88', .4)
  const skirt = new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#77726a', roughness: .9 })
  const high = .88
  // A stretch of wall from one point to another, the room on the side given by the way it faces.
  const run = (x1: number, z1: number, x2: number, z2: number, facing: number, start: number) => {
    const length = Math.hypot(x2 - x1, z2 - z1), x = (x1 + x2) / 2, z = (z1 + z2) / 2
    const out: [number, number] = [Math.sin(facing), Math.cos(facing)]
    const face = new T.PlaneGeometry(length, high)
    const uv = face.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (start + uv.getX(i) * length) / 2)
    add(face, dado, x + out[0] * .004, floor + high / 2, z + out[1] * .004).rotation.y = facing
    add(new T.CylinderGeometry(.012, .012, length, 10).rotateZ(Math.PI / 2), rail, x + out[0] * .006, floor + high, z + out[1] * .006).rotation.y = facing
    add(new T.BoxGeometry(length, .085, .02), skirt, x + out[0] * .008, floor + .043, z + out[1] * .008).rotation.y = facing
  }
  run(-3.77, south, east, south, Math.PI, 0)
  run(west, north, -2.71, north, 0, .7)
  run(east, south, east, north, -Math.PI / 2, 1.3)

  // Overhead: two steel conduits and three loose black cables along the north wall, saddled, with their boxes.
  const black = new T.MeshStandardMaterial({ color: '#201c18', roughness: .65 })
  const along = (points: [number, number, number][], radius: number, material: T.Material) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal'), points.length * 10, radius, 8), material, 0, 0, 0)
  for (const [drop, off, radius] of [[.07, .024, .013], [.12, .02, .0095]]) {
    add(new T.CylinderGeometry(radius, radius, east - west, 10).rotateZ(Math.PI / 2), rust, (west + east) / 2, ceiling - drop, north + off)
    for (let x = west + .25; x < east; x += .55) add(new T.BoxGeometry(.018, radius * 2 + .012, radius + off), rust, x, ceiling - drop, north + (radius + off) / 2)
  }
  for (let k = 0; k < 3; k++) {
    const points: [number, number, number][] = []
    for (let x = west, i = 0; x < east + .01; x += .4175, i++) {
      points.push([Math.min(x, east - .01), ceiling - .17 - k * .022 - (i % 2) * r() * .05, north + .012 + k * .004])
    }
    along(points, .0045, black)
  }
  for (const x of [-4.35, -3.05]) {
    add(new T.BoxGeometry(.11, .14, .045), rust, x, ceiling - .1, north + .024)
    for (const [dx, dy] of [[-.038, .052], [.038, -.052]]) add(new T.SphereGeometry(.006, 8, 6), black, x + dx, ceiling - .1 + dy, north + .048)
  }

  // The meters on their board, each with a porcelain fuse cutout below and its cable up to the conduit.
  const board = -2.62, face = south - .03
  add(new T.BoxGeometry(.98, .62, .03), wood, board, floor + 1.5, south - .016)
  const china = new T.MeshStandardMaterial({ color: '#cfc8b4', roughness: .3 })
  const case_ = new T.MeshStandardMaterial({ color: '#1d1a17', roughness: .35 })
  for (let i = 0; i < 3; i++) {
    const x = board - .31 + i * .31
    add(new T.BoxGeometry(.19, .25, .085), case_, x, floor + 1.6, face - .04)
    add(new T.PlaneGeometry(.175, .22), paint(meterMap(60 + i), '#ffffff', .25), x, floor + 1.6, face - .0835).rotation.y = Math.PI
    add(new T.BoxGeometry(.085, .09, .045), china, x, floor + 1.33, face - .022)
    add(new T.CapsuleGeometry(.016, .04, 4, 10), case_, x, floor + 1.33, face - .046)
    for (const dy of [-.032, .032]) add(new T.SphereGeometry(.006, 8, 6), rust, x + .028, floor + 1.33 + dy, face - .045)
    for (const side of [-.022, .022]) along([[x + side, floor + 1.29, face - .015], [x + side * 1.2, floor + 1.24, face - .012], [x + side, floor + 1.17, face - .002]], .005, black)
    along([[x, floor + 1.72, face - .03], [x, floor + 1.84, face - .008], [x + .03 * (i - 1), floor + 2.1, south - .014], [board - .31 + i * .025, ceiling - .05, south - .014]], .0065, black)
  }
  for (const [x, y] of [[-.45, .27], [.45, .27], [-.45, -.27], [.45, -.27]]) add(new T.SphereGeometry(.009, 8, 6), rust, board + x, floor + 1.5 + y, face - .002)

  // Bills pasted over one another, one half torn away.
  const bill = new T.TextureLoader().load(overdue)
  bill.colorSpace = T.SRGBColorSpace
  bill.anisotropy = 8
  const pasted = new T.MeshStandardMaterial({ map: bill, color: '#b8b2a0', roughness: .95, alphaTest: .5 })
  for (const [x, y, z, facing, tilt] of [[-1.82, 1.42, south - .006, Math.PI, .05], [-3.55, 1.5, north + .006, 0, -.03], [-3.27, 1.44, north + .007, 0, .07]]) {
    add(new T.PlaneGeometry(.22, .33), pasted, x, floor + y, z).rotation.set(0, facing, tilt, 'YXZ')
  }

  // A rice-straw broom and a tin bucket left in the corner under the window.
  const straw = new T.MeshStandardMaterial({ ...scan('wood_table_001'), color: '#e0bd78', roughness: 1 })
  const foot = new T.Vector3(-1.84, floor + .3, -.69), head = new T.Vector3(-1.65, floor + 1.28, -.6)
  const stick = head.clone().sub(foot)
  const handle = add(new T.CylinderGeometry(.012, .012, stick.length(), 8), wood, ...foot.clone().add(head).multiplyScalar(.5).toArray())
  handle.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), stick.normalize())
  for (let i = 0; i < 150; i++) {
    const a = r() * 7, spread = r()
    const tip = new T.Vector3(foot.x - .06 + Math.cos(a) * spread * .08, floor + .008 + r() * .02, foot.z + Math.sin(a) * spread * .045)
    const tie = foot.clone().add(new T.Vector3(Math.cos(a) * .012, r() * .03, Math.sin(a) * .012))
    const stalk = add(new T.CylinderGeometry(.0022, .0016, tie.distanceTo(tip), 4), straw, ...tip.clone().add(tie).multiplyScalar(.5).toArray())
    stalk.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tie.sub(tip).normalize())
  }
  add(new T.TorusGeometry(.022, .006, 6, 16).rotateX(Math.PI / 2), rust, foot.x, foot.y, foot.z)
  const tin = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#c4c2b8', roughness: .45, metalness: .65, side: T.DoubleSide })
  add(new T.CylinderGeometry(.11, .085, .2, 24, 1, true), tin, -2.02, floor + .105, -.66)
  add(new T.CircleGeometry(.085, 24).rotateX(-Math.PI / 2), tin, -2.02, floor + .012, -.66)
  for (const [y, at] of [[.205, .11], [.012, .086]]) add(new T.TorusGeometry(at, .005, 6, 28).rotateX(Math.PI / 2), tin, -2.02, floor + y, -.66)
  add(new T.TorusGeometry(.11, .0028, 6, 24, Math.PI), rust, -2.02, floor + .2, -.66).rotation.x = 1.9

  // A doorway earth god under the meters: a red lacquer tablet with its two red electric candles, an incense
  // tin and three oranges, and the red warmth they throw up the dado. Words are the customary ones. Inferred.
  const shrine = -2.5, back = south - .03
  const lacquer = new T.MeshStandardMaterial({ color: '#8e1f16', roughness: .32 })
  const gilt = new T.MeshStandardMaterial({ color: '#c99a3a', roughness: .35, metalness: .7 })
  const tablet = canvasMap(128, 192, c => {
    c.fillStyle = '#a3231a'; c.fillRect(0, 0, 128, 192)
    c.strokeStyle = '#e2b552'; c.lineWidth = 6; c.strokeRect(9, 9, 110, 174)
    c.fillStyle = '#f0ca66'; c.textAlign = 'center'; c.font = 'bold 29px "KaiTi","Noto Serif CJK TC",serif'
    ;[...'門口土地財神'].forEach((ch, i) => c.fillText(ch, i < 3 ? 80 : 46, 54 + (i % 3) * 52))
  })
  add(new T.BoxGeometry(.2, .29, .03), lacquer, shrine, floor + .29, back + .012)
  add(new T.PlaneGeometry(.17, .255), paint(tablet, '#ffffff', .4), shrine, floor + .29, back - .004).rotation.y = Math.PI
  add(new T.BoxGeometry(.26, .025, .1), lacquer, shrine, floor + .448, back - .02)
  add(new T.BoxGeometry(.3, .035, .15), lacquer, shrine, floor + .128, back - .045)
  for (const x of [-.13, .13]) add(new T.BoxGeometry(.025, .12, .12), lacquer, shrine + x, floor + .057, back - .045)
  const flame = new T.MeshBasicMaterial({ color: '#ff6a3a' })
  for (const x of [-.115, .115]) {
    add(new T.CylinderGeometry(.009, .012, .075, 10), lacquer, shrine + x, floor + .183, back - .05)
    add(new T.SphereGeometry(.013, 10, 8), flame, shrine + x, floor + .232, back - .05).scale.y = 1.5
  }
  add(new T.CylinderGeometry(.033, .028, .055, 16), gilt, shrine, floor + .173, back - .085)
  for (let i = 0; i < 3; i++) {
    add(new T.CylinderGeometry(.0016, .0016, .15, 5), lacquer, shrine + (i - 1) * .012, floor + .27, back - .085).rotation.z = (1 - i) * .12
    add(new T.SphereGeometry(.0028, 6, 4), flame, shrine + (i - 1) * .021, floor + .345, back - .085)
  }
  const orange = new T.MeshStandardMaterial({ color: '#d9761c', roughness: .55 })
  for (const [x, y] of [[-.064, .17], [-.022, .17], [-.043, .2]]) add(new T.SphereGeometry(.024, 14, 10), orange, shrine + x, floor + y, back - .07)
  const warmth = canvasMap(128, 128, c => {
    const f = c.createRadialGradient(64, 76, 4, 64, 66, 62)
    f.addColorStop(0, 'rgba(170,52,20,.75)'); f.addColorStop(.45, 'rgba(100,30,12,.3)'); f.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = f; c.fillRect(0, 0, 128, 128)
  })
  const halo = new T.MeshBasicMaterial({ map: warmth, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  add(new T.PlaneGeometry(.9, .8), halo, shrine, floor + .32, south - .009).rotation.y = Math.PI
  add(new T.PlaneGeometry(.7, .4).rotateX(-Math.PI / 2), halo, shrine, floor + .008, south - .22)
  // A pair of rubber slippers kicked off beside it.
  const rubber = new T.MeshStandardMaterial({ color: '#2f5f8a', roughness: .7 })
  for (const [x, z, turn] of [[-3.02, -.7, .25], [-2.9, -.74, -.1]]) {
    add(new T.CapsuleGeometry(.038, .13, 4, 10).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1.1, .24, 1), rubber, x, floor + .014, z).rotation.y = turn
    for (const side of [-1, 1]) add(new T.CylinderGeometry(.0045, .0045, .068, 6).rotateZ(side * 1.05), lacquer, x + side * .026, floor + .04, z + .02).rotation.y = turn
  }

  // Sweepings along the walls: paper, peel and cigarette ends.
  const scraps = [new T.MeshStandardMaterial({ color: '#6a6252', roughness: 1, side: T.DoubleSide }), new T.MeshStandardMaterial({ color: '#4a3420', roughness: 1, side: T.DoubleSide }), china]
  for (let i = 0; i < 55; i++) {
    const end = r() < .3, x = west + .05 + r() * (east - west - .1), depth = .01 + r() * r() * .14
    const z = r() < .5 ? north + depth : south - depth
    if (end) add(new T.CylinderGeometry(.004, .004, .025, 6).rotateZ(Math.PI / 2), china, x, floor + .009, z).rotation.y = r() * 7
    else {
      const size = .012 + r() * r() * .04
      add(new T.CircleGeometry(size, 3 + Math.floor(r() * 4)), scraps[Math.floor(r() * 2)], x, floor + .007 + r() * .004, z).rotation.set(-Math.PI / 2 + (r() - .5) * .3, 0, r() * 7)
    }
  }
}
