// From project/ run node tools/motion/city/prepare.mjs ../.local/routes.json [group]
import { writeFileSync } from 'node:fs'
import { catalogue } from './catalogue.mjs'

const [file, group] = process.argv.slice(2)
const { routes, beats } = catalogue(group)
if (file) writeFileSync(file, JSON.stringify(routes, null, 2) + '\n')
console.log(beats.length, 'motions for', new Set(beats.map(b => b.actor)).size, 'roles')
