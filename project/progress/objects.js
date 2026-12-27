// The surface passes of the earlier texture loop, one log per object in progress/objects/<id>.json:
// { key, id, object, status, score, notes, passes: [{ n, score, note, image }] }. The Scoring tab reads them.
// Images live in public/progress/textures and are named obj-<id>-<name>.webp.
export const logs = Object.values(import.meta.glob('./objects/*.json', { eager: true, import: 'default' }))
