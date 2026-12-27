// A stretch of stair wall pasted over with bills, the newer across the older: painted bills and notices and
// letterpress handbills for carriers and fitters, all damp-marked in the same way. All firms and numbers are invented.
// Metres, centred, on a wall facing +Z at z = 0.
import * as T from 'three'
import dentist from '../clinic-bills/dentist.webp'
import herbalist from '../clinic-bills/herbalist.webp'
import skin from '../clinic-bills/skin-clinic.webp'
import western from '../clinic-bills/western-doctor.webp'
import overdue from '../clinic-bills/overdue.webp'
import toLet from '../stair-bills/to-let.webp'
import notice from '../stair-bills/stair-notice.webp'
import { lightGraphics } from '../../../../engine/quality'
import { random } from '../../../../engine/objects'
import { sceneImage } from '../../../../engine/scene-image'
import { canvasMap } from '../../../materials/canvas-map'
import { hold } from '../../../materials/painted'
import { handbill, weathered, type Handbill } from '../handbill'
import { pastedPaper, pasteSmear, loosen, dogEar, cockle } from '../pasted-paper'

// The painted sheets and their sizes on the wall.
const pictures = {
  dentist: [dentist, .23, .345], herbalist: [herbalist, .23, .345], skin: [skin, .23, .345], western: [western, .23, .345],
  overdue: [overdue, .22, .33], 'to-let': [toLet, .17, .255], notice: [notice, .3, .22],
} as const

/** What the wall has done to a printed sheet, painted over its picture without filling the torn-away parts. */
function aged(c: CanvasRenderingContext2D, seed: number) {
  const { width: w, height: h } = c.canvas, r = random(seed * 31 + 5)
  c.save()
  c.globalCompositeOperation = 'source-atop'
  weathered(c, seed)
  // The tide line where rising damp stopped.
  c.strokeStyle = 'rgba(82,54,20,.34)'
  c.lineWidth = w * .008
  c.beginPath()
  const tide = .72 + r() * .14, lean = r() * .1 - .05
  for (let x = 0; x <= w + 16; x += 16) c.lineTo(x, h * (tide + lean * x / w + .018 * Math.sin(x / w * 17 + seed) + .008 * r()))
  c.stroke()
  // Rubbed patches where shoulders skinned the print down to the paper's fibres.
  for (let i = 0; i < 240; i++) {
    const clump = i % 3
    const x = w * ((.2 + clump * .31 + seed % 5 * .07) % 1 + (r() - .5) * .2), y = h * (.3 + clump * .22 + (r() - .5) * .14)
    c.fillStyle = `rgba(214,204,178,${.2 + r() * .45})`
    c.fillRect(x, y, w * (.004 + r() * .02), h * (.002 + r() * .006))
  }
  c.restore()
}

const loaded = new Map<string, T.MeshStandardMaterial>()
function printed(url: string, width: number, height: number, seed: number) {
  const key = url + seed
  let material = loaded.get(key)
  if (!material) {
    const w = lightGraphics ? 192 : 512, h = Math.round(w * height / width)
    // Left clear until the picture arrives, then painted once with its own damp.
    const map = canvasMap(w, h, () => {}, true)
    map.anisotropy = 8
    hold(sceneImage(url).then(image => {
      const surface = map.image as HTMLCanvasElement, c = surface.getContext('2d')!
      c.drawImage(image, 0, 0, surface.width, surface.height)
      aged(c, seed)
      map.needsUpdate = true
    }))
    loaded.set(key, material = new T.MeshStandardMaterial({ map, color: '#cfc8b8', bumpMap: cockle(Math.round(256 * height / width), seed),
      bumpScale: 1.1, alphaTest: .5, roughness: .88, side: T.DoubleSide }))
  }
  return material
}

const notices: Handbill[] = [
  { firm: '\u{5229}\u{8a18}\u{642c}\u{904b}', head: '\u{642c}\u{5c4b}\u{9001}\u{8ca8}', services: ['\u{4e0a}\u{6a13}\u{843d}\u{6a13} \u{50f9}\u{5ee4}', '\u{96a8}\u{53eb}\u{96a8}\u{5230}'], number: '3-821 604', picture: 'porter', layout: 0, paper: '#d9b7a2', ink: '#8e2418' },
  { firm: '\u{6c38}\u{660c}\u{6c34}\u{96fb}', head: '\u{901a}\u{6e20}\u{4fee}\u{5589}', services: ['\u{6c34}\u{6876}\u{6c34}\u{58d3}', '\u{96fb}\u{7dda}\u{6539}\u{5efa}'], number: '3-276 915', picture: 'tap', layout: 1, paper: '#d8d0b4', ink: '#22303c' },
  { firm: '\u{5408}\u{8208}', head: '\u{56de}\u{6536}\u{820a}\u{7269}', services: ['\u{96fb}\u{8996}\u{96ea}\u{6ac3}', '\u{5373}\u{6642}\u{73fe}\u{91d1}'], number: '3-540 188', picture: 'truck', layout: 2, paper: '#d6c48e', ink: '#3a241a' },
]

type Print = keyof typeof pictures | 0 | 1 | 2
// [x, y, tilt, which]: later entries lie over earlier ones. Numbers are handbills, names are painted sheets.
const spreads: Record<'wide' | 'column', [number, number, number, Print][]> = {
  // About .95 wide and .75 high: the doctors' bills among the tradesmen's.
  wide: [[-.33, .13, .05, 2], [.02, .2, -.03, 'western'], [.33, .1, .07, 0], [-.2, -.05, -.06, 'dentist'],
    [.14, -.09, .02, 1], [.37, -.2, -.09, 'herbalist'], [-.36, -.22, .1, 0], [-.04, -.24, .04, 'skin']],
  // About .42 wide and .8 high, for a narrow pier: notices, a room to let and one fitter pasted twice over.
  column: [[.01, .26, -.03, 'notice'], [-.09, .06, .05, 1], [.09, .02, -.07, 'to-let'],
    [-.06, -.2, .04, 'overdue'], [.1, -.26, -.06, 1]],
}

/** A spread of bills, wide or in a narrow column. */
export function billWall(seed = 5, spread: keyof typeof spreads = 'wide') {
  const g = new T.Group()
  for (const [i, [x, y, tilt, which]] of spreads[spread].entries()) {
    const s = seed + i * 13
    let sheet: T.Mesh, width: number, height: number
    if (typeof which === 'number') {
      width = .19; height = .26
      sheet = pastedPaper(width, height, s, notices[which].paper, c => { handbill(c, notices[which]); weathered(c, s) })
    } else {
      const [url, w, h] = pictures[which]
      width = w; height = h
      sheet = new T.Mesh(new T.PlaneGeometry(width, height), printed(url, width, height, s))
      loosen(sheet, s, .02)
    }
    pasteSmear(sheet, width, height, s)
    if (i % 3 === 1) dogEar(sheet, width, height, s, .022)
    sheet.position.set(x, y, .004 + i * .0009)
    sheet.rotation.z = tilt
    g.add(sheet)
  }
  return g
}
