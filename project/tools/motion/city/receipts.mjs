// From project/ run node tools/motion/city/receipts.mjs ../.local/routes.json
// Goes through the publisher's own naming function. No network requests.
import { readFileSync } from 'node:fs'
import { cpuKeys } from '../../contribute/compute.js'

const routes = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const jobs = await Promise.all(Object.entries(routes).map(async ([name, spec]) => ({ name, ...await cpuKeys(name, spec) })))
console.log(JSON.stringify(jobs))
