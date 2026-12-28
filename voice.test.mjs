import assert from 'node:assert/strict'
import test from 'node:test'
import {validVoice} from './voice.js'
import {fresh, makeLesson} from './core.js'
import {backup, restore} from './settings.js'

test('voice notes accept only embedded audio data in supported formats', () => {
  for (const type of ['webm', 'ogg', 'mp4']) {
    assert.ok(validVoice('data:audio/' + type + ';base64,YWJj'))
  }
  for (const bad of [null, {}, [], 'https://example.com/x.mp4', 'javascript:alert(1)',
    'data:text/html;base64,YWJj', 'data:audio/svg+xml;base64,YWJj', 'data:audio/webm;base64,',
    'data:audio/webm;base64,====', 'data:audio/ogg;base64,X', 'data:audio/mp4;base64,AAAA=A==']) {
    assert.equal(validVoice(bad), false)
  }
})

test('voice note limit counts decoded bytes even when base64 lengths match', () => {
  const clip = n => 'data:audio/webm;base64,' + Buffer.alloc(n).toString('base64')
  const limit = 200 * 1024
  assert.equal(clip(limit).length, clip(limit+1).length)
  assert.ok(validVoice(clip(limit)))
  assert.equal(validVoice(clip(limit+1)), false)
})

test('journal backups keep voice notes, reject external audio and accept older entries', async () => {
  const db = fresh()
  db.lessons.push(makeLesson({text:'A card'}), makeLesson({text:'A second card'}))
  db.lessons[0].voice = 'data:audio/webm;base64,AA=='
  assert.deepEqual(await restore(await backup(db)), db)
  db.lessons[0].voice = 'https://example.com/track.mp4'
  await assert.rejects(restore(JSON.stringify(db)))
})
