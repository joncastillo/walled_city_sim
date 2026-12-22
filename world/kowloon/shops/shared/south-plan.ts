import { street } from '../../survey/south'
import { halfWidth, laneStart } from '../../survey/map'
export { street }

export const setback = 11.9 - street.south
export const passage = { north: laneStart - halfWidth, south: laneStart + halfWidth }
export const shop = { west: 14.1, east: 17.5, back: 15.1 - setback, doorLeft: 15.06, doorRight: 16.54 }
export const shopCounter = { west: 16.52, east: 17.38, north: 12.94 - setback, south: 14.66 - setback }
export const bikeShop = { x: 5.5, west: 3.8, east: 7.2 }
export const porkShop = { x: 12.3, west: 10.7, east: 13.9 }
