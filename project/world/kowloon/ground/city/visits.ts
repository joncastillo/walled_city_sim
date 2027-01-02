import routes from './data/paths.json'
import settings from './data/settings.json'
import { roofAt } from './roof-plan'
import { cityAt } from './plan'

type Visit = { key: string, name: string, x: number, z: number, y: number, yaw: number, pitch: number }

function onPath(key: string, name: string, id: string, point: number, facing?: number, pitch = 0): Visit {
  const {at} = routes.find(row => row.id === id)!
  const x = at[2*point], z = at[2*point+1]
  const yaw = facing ?? Math.atan2(x-at[2*point+2],z-at[2*point+3])
  return { key, name, x, z, y: 0, yaw, pitch }
}

export const visits = [
  { ...settings.roofStart, key:'yiHokRoof', name:'Yi Hok / above the Yamen', yaw:-2.55, pitch:.18 },
  onPath('taiChang','Tai Chang / near No. 8','tai-chang-tap-to-lung-chun',0,-2.12,.28),
  onPath('taiChangShops','Tai Chang / shop fronts','tai-chang-shop-spur',3,-.48),
  onPath('lungChun','Lung Chun Road','lung-chun-road',3,0),
  onPath('westBank','West boundary','west-bank',2),
  onPath('yiHok','Yi Hok Building','yamen-west-door',1,1.34,-.13),
  onPath('yamen','Courtyard','yamen-yard',2),
  onPath('loYan','Lo Yan Street','lo-yan',3),
  onPath('no26','Covered turn by No. 26','tung-tau-26',1),
  onPath('estateWest','Mei Tung Estate','mei-tung-footway',2,1.18,-.18),
  onPath('eastPark','Tung Tsing Road Sitting Out Area','east-park',2),
]

export function validVisits() {
  return visits.every(p => Number.isFinite(p.yaw) && (p.y>0
    ? roofAt(p.x,p.z,p.y)?.lot===settings.roofStart.lot : cityAt(p.x,p.z)))
}
