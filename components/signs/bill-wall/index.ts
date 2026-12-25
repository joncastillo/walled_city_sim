// A stretch of stair wall pasted over with bills, the newer across the older: the painted doctors' bills of
// clinic-bills and letterpress handbills for carriers and fitters. All firms and numbers are invented.
// Metres, centred, on a wall facing +Z at z = 0.
import * as T from 'three'
import dentist from '../clinic-bills/dentist.webp'
import herbalist from '../clinic-bills/herbalist.webp'
import skin from '../clinic-bills/skin-clinic.webp'
import western from '../clinic-bills/western-doctor.webp'
import { handbill, weathered, type Handbill } from '../handbill'
import { pastedPaper, pasteSmear, loosen, dogEar } from '../pasted-paper'

const pictures = [dentist, herbalist, skin, western]
const loaded = new Map<string, T.MeshStandardMaterial>()
function printed(url: string) {
  let material = loaded.get(url)
  if (!material) {
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    loaded.set(url, material = new T.MeshStandardMaterial({ map, color: '#cfc8b8', alphaTest: .5, roughness: .9, side: T.DoubleSide }))
  }
  return material
}

const notices: Handbill[] = [
  { firm: '\u{5229}\u{8a18}\u{642c}\u{904b}', head: '\u{642c}\u{5c4b}\u{9001}\u{8ca8}', services: ['\u{4e0a}\u{6a13}\u{843d}\u{6a13} \u{50f9}\u{5ee4}', '\u{96a8}\u{53eb}\u{96a8}\u{5230}'], number: '3-821 604', picture: 'porter', layout: 0, paper: '#d9b7a2', ink: '#8e2418' },
  { firm: '\u{6c38}\u{660c}\u{6c34}\u{96fb}', head: '\u{901a}\u{6e20}\u{4fee}\u{5589}', services: ['\u{6c34}\u{6876}\u{6c34}\u{58d3}', '\u{96fb}\u{7dda}\u{6539}\u{5efa}'], number: '3-276 915', picture: 'tap', layout: 1, paper: '#d8d0b4', ink: '#22303c' },
  { firm: '\u{5408}\u{8208}', head: '\u{56de}\u{6536}\u{820a}\u{7269}', services: ['\u{96fb}\u{8996}\u{96ea}\u{6ac3}', '\u{5373}\u{6642}\u{73fe}\u{91d1}'], number: '3-540 188', picture: 'truck', layout: 2, paper: '#d6c48e', ink: '#3a241a' },
]

/** A spread about .95 wide and .75 high. */
export function billWall(seed = 5) {
  const g = new T.Group()
  // [x, y, tilt, which]: later entries lie over earlier ones. Numbers are handbills, names are painted bills.
  const spread = [[-.33, .13, .05, 'n2'], [.02, .2, -.03, 'p3'], [.33, .1, .07, 'n0'], [-.2, -.05, -.06, 'p0'],
    [.14, -.09, .02, 'n1'], [.37, -.2, -.09, 'p1'], [-.36, -.22, .1, 'n0'], [-.04, -.24, .04, 'p2']] as const
  for (const [i, [x, y, tilt, which]] of spread.entries()) {
    const n = +which[1], s = seed + i * 13
    let sheet: T.Mesh, width: number, height: number
    if (which[0] === 'n') {
      width = .19; height = .26
      sheet = pastedPaper(width, height, s, notices[n].paper, c => { handbill(c, notices[n]); weathered(c, s) })
    } else {
      width = .23; height = .345
      sheet = new T.Mesh(new T.PlaneGeometry(width, height), printed(pictures[n]))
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
