import * as T from 'three'
import { tag } from '../../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import { loosen, pasteSmear } from '../../../../components/signs/pasted-paper'
import { lot, door } from '../../buildings/kwong-wing/site'
import westernDoctor from '../../../../components/signs/clinic-bills/western-doctor.webp'
import dentist from '../../../../components/signs/clinic-bills/dentist.webp'
import skinClinic from '../../../../components/signs/clinic-bills/skin-clinic.webp'
import herbalist from '../../../../components/signs/clinic-bills/herbalist.webp'

// Doctors' and dentists' bills pasted on the lane front of Kwong Wing. The practitioners are made up.
export function doctorBills(g: T.Group) {
  const sheets = [
    [westernDoctor, 'western', 'Western medicine. Colds, fevers, injections and medicine. Doctor Leung Kwok-tung.'],
    [dentist, 'dentist', 'Dentist Wong Chi-ming. Dentures, fillings and painless extractions.'],
    [skinClinic, 'skin', 'Skin complaints. Ringworm, eczema, spots and athlete\'s foot. Doctor Cheng.'],
    [herbalist, 'herbalist', 'Chinese medicine. Pulse reading and prescriptions for coughs and stomach pain.'],
  ] as const
  sheets.forEach(([url, key, text], i) => {
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const material = new T.MeshLambertMaterial({ map, alphaTest: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .08 })
    const mesh = new T.Mesh(new T.PlaneGeometry(.26, .39), material)
    loosen(mesh, 41 + i)
    pasteSmear(mesh, .26, .39, 41 + i)
    // Lit live, so the baked light maps stay as they are.
    mesh.userData.excludeFromBake = true
    mesh.rotation.set(0, Math.PI / 2, [.03, -.04, .02, -.02][i])
    mesh.position.set(lot.east + .235 + i * .001, [1.62, 1.5, 1.66, 1.52][i], door.from - .42 - i * .31)
    notice(g, mesh, 'doctor-bill-' + key, text, .26, .39)
    g.add(tag(mesh, 'doctor-bill-' + key))
  })
}
