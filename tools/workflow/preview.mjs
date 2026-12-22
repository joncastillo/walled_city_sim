// Disposable Cloudflare D1 binding for evaluating a command before publication.
import { Miniflare } from 'miniflare'
import { createInterface } from 'node:readline'
import { readFileSync } from 'node:fs'

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  .trim().split(/;\s*\n(?=CREATE )/)
let runtime, db

async function load(tables) {
  await runtime?.dispose()
  runtime = new Miniflare({
    modules: true,
    script: 'export default {}',
    d1Databases: ['SCENE'],
    d1Persist: false,
    host: '127.0.0.1',
  })
  db = await runtime.getD1Database('SCENE')
  const statements = [db.prepare('PRAGMA defer_foreign_keys=ON')]
  for (const sql of schema) {
    statements.push(db.prepare(sql))
    const table = /^CREATE TABLE "?([a-z_]+)"?/i.exec(sql)?.[1]
    if (!table || !tables[table]?.length) continue
    const rows = tables[table]
    const cols = rows[0].map((_, i) => "json_extract(value,'$[" + i + "]')")
    const insert = db.prepare('INSERT INTO ' + table + ' SELECT ' + cols.join(',') + ' FROM json_each(?)')
    for (let i = 0; i < rows.length; i += 250) {
      statements.push(insert.bind(JSON.stringify(rows.slice(i, i + 250))))
    }
  }
  await db.batch(statements)
  return {}
}

async function handle({tables, sql, params}) {
  if (tables) return load(tables)
  const statement = db.prepare(sql).bind(...params)
  if (/^\s*(select|pragma|with)\b/i.test(sql)) {
    const [columns, ...rows] = await statement.raw({columnNames:true})
    return { columns, rows }
  }
  return (await statement.run()).meta
}

try {
  for await (const line of createInterface({ input: process.stdin })) {
    try {
      console.log(JSON.stringify(await handle(JSON.parse(line))))
    } catch (err) {
      console.log(JSON.stringify({error:err.message}))
    }
  }
} finally {
  await runtime?.dispose()
}
