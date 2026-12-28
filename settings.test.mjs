import test from 'node:test'
import assert from 'node:assert/strict'
import {backup,restore} from './settings.js'
import {fresh,makeLesson} from './core.js'

const db = fresh()
db.lessons.push(makeLesson({text:'A personal lesson — 私の経験 🌱',tags:['Learning']}))
const phrase = 'A test phrase for local round trips'

test('plain backup preserves all data and requires a valid Zero World journal',async () => {
  const plain = await backup(db)
  assert.deepEqual(await restore(plain),db)
  await assert.rejects(restore('{"format":"zero-world/1"}'))
  await assert.rejects(restore(plain,phrase))
  await assert.rejects(restore('{"__proto__":{}}'))
  await assert.rejects(backup(db,''))
})

test('protected exports round trip locally and reject an incorrect passphrase',async () => {
  const file = await backup(db,phrase)
  assert.ok(!file.includes(phrase))
  assert.ok(!file.includes(db.lessons[0].text))
  assert.deepEqual(await restore(file,phrase),db)
  await assert.rejects(restore(file,'a different passphrase'))
  await assert.rejects(restore(file))
})
