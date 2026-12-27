// Photos that show by where Mei stands, so a shop's pictures come up whichever way she faces.
// South Street, in the street's own frame (world/kowloon/survey/south.ts): x runs east along it, z south across it
// from the north fronts at 5.1 to the south fronts at 8.3. Each box takes its shop and its own half of the street.
type Place = { name: string, west: number, east: number, north: number, south: number, photos: string[] }

export const southStreetPlaces: Place[] = [
  { name: 'Dentist', west: 12.05, east: 18.25, north: .3, south: 7.1, photos: ['moma98', 'city4'] },
  { name: 'Wah Sing', west: 18.35, east: 21.55, north: 1.3, south: 7.1, photos: ['blue3', 'study-7'] },
  { name: 'Painted sign wall', west: 22.3, east: 24.3, north: 5.1, south: 8.3, photos: ['study-1'] },
  { name: 'Meat drum', west: 9.6, east: 10.7, north: 6.3, south: 8.3, photos: ['barbecue-meat-factory'] },
  { name: 'Roast pork workshop', west: 10.7, east: 13.9, north: 6.3, south: 9.3, photos: ['char-siu-carcasses', 'barbecue-meat-factory'] },
  { name: 'Fish balls', west: 17.5, east: 18.9, north: 6.3, south: 8.4, photos: ['fish-ball-factory'] },
  { name: 'Candy wrapping', west: 20.5, east: 23.75, north: 6.3, south: 9.5, photos: ['city2'] },
]

// Nearest first, by distance along the street from the middle of each box.
export function placePhotos(places: Place[], x: number, z: number) {
  const off = (p: Place) => Math.abs(x - (p.west + p.east) / 2)
  return places.filter(p => x > p.west && x < p.east && z > p.north && z < p.south)
    .sort((a, b) => off(a) - off(b)).flatMap(p => p.photos)
}
