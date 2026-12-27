// Sorts the files of the street by the places in the Locations list, so that a new place there is a new row in the menu.
type Spot = { x: number, z: number, y?: number }
// A file with no box is used everywhere, such as the lamps.
export type StreetFile = { address: string, box?: number[] }
export const shared = 'Seen from several places'
// Something this wide, in metres, stands in more than one place.
const wide = 25

export function groupFiles(files: StreetFile[], places: { group: string, at: Spot }[], away: (box: number[], at: Spot) => number) {
  const groups = new Map<string, string[]>()
  for (const { group } of places) groups.set(group, [])
  groups.set(shared, [])
  for (const { address, box } of files) {
    let name = shared, least = Infinity
    if (box && Math.max(box[3] - box[0], box[5] - box[2]) < wide) for (const { group, at } of places) {
      const far = away(box, at)
      if (far < least) [name, least] = [group, far]
    }
    groups.get(name)!.push(address)
  }
  return [...groups].map(([name, addresses]) => ({ name, addresses }))
}

export const megabytes = (bytes: number) => bytes < 1e6 ? 'under 1 MB' : Math.round(bytes / 1e6) + ' MB'
