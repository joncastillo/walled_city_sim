// From project/ run node tools/motion/city/prepare.mjs ../.local/routes.json [group]
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { catalogue } from './catalogue.mjs'

const { positionals: [file, group], values: { cues } } = parseArgs({
  allowPositionals: true, options: { cues: { type: 'string' } }
})
if (file && cues && resolve(file) === resolve(cues)) throw Error('Choose separate files for requests and local cues')
const { routes, beats } = catalogue(group)
if (file) writeFileSync(file, JSON.stringify(routes, null, 2) + '\n')
if (cues) writeFileSync(cues, JSON.stringify(beats, null, 2) + '\n')
console.log(beats.length, 'motions for', new Set(beats.map(b => b.actor)).size, 'roles')
