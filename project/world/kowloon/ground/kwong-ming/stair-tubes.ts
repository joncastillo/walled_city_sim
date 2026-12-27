import type * as T from 'three'
import { sites } from '../sites'
import { setMeiTime } from '../../mei-light'

export function stairTubes(scene: T.Scene) {
  const lamps = sites.map(site => site.lamp(scene))
  const clock = document.querySelector<HTMLSelectElement>('#time')
  return (_time: number, pos: T.Vector3) => {
    const night = clock?.value !== 'day'
    setMeiTime(night)
    for (const lamp of lamps) lamp(pos, night)
  }
}
