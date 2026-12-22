import * as T from 'three'
import { mosquitoCoil } from '../../../../components/household/mosquito-coil'
import { salon } from '../../shops/barber/salon'
import { tag } from '../../../../engine/tag'

// Floor spots for burning coils: by Uncle Keung's counter and in the corner beyond the barber's chair.
export function coils(scene: T.Scene) {
  const spots = [[2.62, 1.72]]
  if (salon.enabled && !salon.closed) spots.push([salon.x - 1.68, salon.z + 1.24])
  const burning = spots.map(([x, z]) => {
    const coil = mosquitoCoil()
    coil.model.position.set(x, .012, z)
    scene.add(tag(coil.model, 'shop-mosquito-coil'))
    return coil
  })
  return (time: number) => burning.forEach(coil => coil.drift(time))
}
