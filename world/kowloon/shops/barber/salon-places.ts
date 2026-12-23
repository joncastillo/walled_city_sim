// Where the salon barber works, in metres from the shop's inside north-west corner: a east, b south.
import routes from './salon-places.json'

export const salonPlaces = {
  stations: routes.stations as unknown as Record<keyof typeof routes.stations, { at: [number, number], face: [number, number] }>,
  // The customer in the first chair.
  client: [1.036, .928] as [number, number],
  // The top of the barber's rolling tray (a, height, b). The stand itself is placed from here in salon-shop.ts.
  // His glass of tea on the counter (a, height, b).
  tea: [1.73, .955, .2] as [number, number, number],
  tray: [2.02, 1.015, .8] as [number, number, number],
}
