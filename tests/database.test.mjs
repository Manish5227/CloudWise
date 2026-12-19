import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PRESETS } from '../lib/config.mjs'
import { validate } from '../lib/estimate.mjs'

// PGlite runs a PostgreSQL engine locally. The production app never imports it.
test('migration, immutable scenario links, validation and denied listing', async () => {
  const db = new PGlite()
  try {
    await db.exec('create role anon; create role authenticated;')
    const migration = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8')
    await db.exec(migration)
    await db.exec(migration)
    await db.exec('set role anon')
    const input = validate(PRESETS[0])
    const write = (w) =>
      db.query('select public.cw_save($1,$2) as snapshot', ['Demo', JSON.stringify(w)])
    const { rows } = await write(input)
    const snapshot = rows[0].snapshot
    const res = await db.query('select public.cw_get($1) as snapshot', [snapshot.id])
    assert.deepEqual(res.rows[0].snapshot.workload, input)
    await assert.rejects(() => db.query('select * from public.cw_scenarios'), /permission denied/)
    await assert.rejects(() => db.query('delete from public.cw_scenarios'), /permission denied/)
    await assert.rejects(() => write({}), /Invalid scenario/)
    await assert.rejects(() => write({ ...input, traffic: Array(24).fill(-1) }), /Invalid traffic/)
  } finally {
    await db.close()
  }
})
