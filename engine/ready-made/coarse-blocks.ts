// Consolidate nearby coplanar slabs at a distance. Keep separate wall planes apart so a lane does not become a solid block.
const entries = 8, cell = 200, plane = 12

export function coarseBlocks(all: Int16Array, first: number, end: number) {
  const groups = new Map<string, { box: number[], area: number }>()
  for (let i = first; i < end; i++) {
    const box = Array.from(all.subarray(i * entries, (i + 1) * entries))
    const lengths = [0, 1, 2].map(n => box[n + 3] - box[n])
    const axis = lengths.indexOf(Math.min(...lengths))
    const area = lengths[(axis + 1) % 3] * lengths[(axis + 2) % 3]
    if (lengths[axis] > 25 || area < 1000) continue
    const home = lengths.map((_, n) => Math.round((box[n] + box[n + 3]) / 2 / (n === axis ? plane : cell)))
    const key = [axis, ...home].join(), group = groups.get(key)
    if (!group) { groups.set(key, { box, area }); continue }
    for (let n = 0; n < 3; n++) {
      group.box[n] = Math.min(group.box[n], box[n])
      group.box[n + 3] = Math.max(group.box[n + 3], box[n + 3])
    }
    if (area > group.area) {
      group.area = area
      group.box[6] = box[6]
      group.box[7] = box[7]
    }
  }
  return Int16Array.from([...groups.values()].flatMap(({ box }) => box))
}
