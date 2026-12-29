// The subject of a task and where it runs are independent. Editing a model
// with a hosted assistant does not require a local GPU. Sizes are in GiB.
export const KINDS = ['rendering', 'characters', 'motion', 'validation', 'narration', 'reports', 'reviews', 'map', 'list', 'other']
export const PROGRAMS = ['blender', 'node', 'python', 'git', 'ffmpeg', 'numpy', 'scipy', 'onnxruntime']
const programs = list => PROGRAMS.filter(name => Array.isArray(list) && list.includes(name))
export const gb = value => Math.max(0, Math.min(4096, Math.floor(Number(value) || 0)))
const estimate = (value, fallback) => Math.ceil(Number(value) || 0) > 0 ? Math.ceil(Number(value)) : fallback
const known = (from, key) => from?.[key] == null ? undefined : gb(from[key])

export function machine(from) {
  return {
    cores: known(from, 'cores'), ram: known(from, 'ram'), free: known(from, 'free'),
    vram: gb(from?.vram), vramFree: known(from, 'vramFree'), disk: known(from, 'disk'),
    programs: programs(from?.programs)
  }
}

export function checkRequirements(from) {
  if (from == null) return
  const invalid = message => { throw Object.assign(new Error(message), { status: 400 }) }
  if (typeof from !== 'object' || Array.isArray(from)) invalid('Send task requirements as an object')
  for (const key of ['cores', 'ram', 'vram', 'disk']) {
    const n = from[key]
    if (n != null && (!['number', 'string'].includes(typeof n) || !String(n).trim() ||
      !Number.isFinite(Number(n)) || Number(n) < 0 || Number(n) > 4096)) invalid('Invalid ' + key + ' requirement')
  }
  if (from.gpu != null && (typeof from.gpu !== 'boolean' || from.gpu !== (Number(from.vram) > 0))) {
    invalid('A GPU task must specify its expected VRAM in GiB')
  }
  if (from.programs != null && (!Array.isArray(from.programs) || from.programs.some(name => !PROGRAMS.includes(name)))) {
    invalid('Unknown program requirement')
  }
}

// Older helpers and existing tasks predate the capacity fields. Only ordinary
// assistant work can use the historical single-helper budget for unknown fields.
export function requirements(kind, from = {}, runner = 'assistant') {
  const scene = ['rendering', 'characters', 'motion', 'map'].includes(kind)
  const vram = estimate(from.vram, 0)
  return { runner, cores: estimate(from.cores, scene ? 2 : 1), ram: estimate(from.ram, scene ? 4 : 1),
    disk: estimate(from.disk, 2), gpu: vram > 0, vram, programs: programs(from.programs) }
}

export function fits(needs, has) {
  const legacy = needs.runner === 'assistant'
  return needs.cores <= (has.cores ?? (legacy ? 2 : 0)) &&
    needs.ram <= Math.min(has.ram ?? (legacy ? 4 : 0), has.free ?? Infinity) &&
    needs.disk <= (has.disk ?? (legacy ? 2 : 0)) &&
    needs.vram <= Math.min(has.vram, has.vramFree ?? has.vram) &&
    needs.programs.every(name => has.programs.includes(name))
}
