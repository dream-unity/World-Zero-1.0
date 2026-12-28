import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseTransfer, pack, prompt, debatePrompt, fieldLimits, choiceLimit, branchLimit, cardLimit, inputLimit} from './transfer.js'
import {examples} from './examples.js'

const lesson = 'I can choose what I give my life to.'
const link = '[Import into Zero World](https://philosophyofintelligence.life/zero-world-1.0/#distil)'
const block = text => ['```json', text, '```'].join('\n')

test('complete example cards remain identical, including every branch and exact wording', () => {
  const cards = [...examples,{...examples[0], quote:' “Where does that leave us?”\n\n  {Here} 🌏 '}]
  const packet = pack(cards)
  assert.equal(JSON.parse(packet).format,'zero-world/cards-1')
  assert.deepEqual(parseTransfer(packet),cards)
  assert.equal(pack(parseTransfer(packet)),packet)
  assert.deepEqual(parseTransfer('\ufeff'+packet.replaceAll('\n','\r\n')),cards)
  assert.deepEqual(parseTransfer(JSON.stringify(cards[0])),[cards[0]])
  assert.deepEqual(parseTransfer(JSON.stringify(cards)),cards)
  assert.deepEqual(parseTransfer(pack([])),[])
})

test('accept replies with surrounding prose, import and file links, and multiple code blocks', () => {
  const packet = pack(examples)
  const chat = [block(packet),link,'[Zero-World.json](sandbox:/mnt/data/Zero-World.json)'].join('\n')
  assert.deepEqual(parseTransfer(chat),examples)
  assert.deepEqual(parseTransfer(chat.replace(block(packet),packet)),examples)
  assert.deepEqual(parseTransfer(chat.replace(block(packet),JSON.stringify(examples))),examples)
  assert.deepEqual(parseTransfer(chat.replaceAll('\n','\r\n')),examples)
  assert.deepEqual(parseTransfer(link+'\n'+packet),examples)
  assert.deepEqual(parseTransfer(packet+'\n'+link),examples)
  assert.deepEqual(parseTransfer('Here is your card\n'+packet+'\nKeep only what fits.'),examples)
  assert.deepEqual(parseTransfer(examples.map(c=>block(JSON.stringify(c))).join('\n\n')),examples)
  assert.deepEqual(parseTransfer('~~~\n'+packet+'\n~~~'),examples)
})

test('markdown labels and outlines support alternatives and multiple cards', () => {
  const [a,b,c] = parseTransfer(`A few ideas emerged from our conversation.

### Card 1 — A quiet evening
- **Scene:** You had one free hour before the show.
- **Question**: How do you spend it?
- **Choices**:
  - I would paint → Which colour?
  - I would sleep | Where could you rest?
- **Follow-up** — Who would know?
- **Core lesson:** ${lesson}
- Day 3 — Philosophical opposition: When might I regret this?
- **Day 7 — Existential reversal:** What changes tomorrow?
- 0: Their opinion is theirs.
- 1: I will take one step.
---
## Card 2
**Title**
The choice
**Front**
Which would you choose?
**Back**
One thing at a time.
**Quote:** “It depends.”
**Source:** A debate

### Flashcard 3
**Lesson**: There might be another explanation.`)
  assert.equal(a.title,'A quiet evening')
  assert.equal(a.scene,'You had one free hour before the show.')
  assert.equal(a.question,'How do you spend it?')
  assert.deepEqual(a.branches,[{choice:'I would paint',question:'Which colour?'},{choice:'I would sleep',question:'Where could you rest?'}])
  assert.equal(a.followup,'Who would know?')
  assert.equal(a.lesson,lesson)
  assert.equal(a.objection,'When might I regret this?')
  assert.equal(a.reversal,'What changes tomorrow?')
  assert.equal(a.zero,'Their opinion is theirs.')
  assert.equal(a.one,'I will take one step.')
  assert.equal(b.title,'The choice')
  assert.equal(b.question,'Which would you choose?')
  assert.equal(b.quote,'“It depends.”')
  assert.equal(b.source,'A debate')
  assert.equal(b.lesson,'One thing at a time.')
  assert.equal(c.lesson,'There might be another explanation.')
})

test('a single lesson is sufficient, and absent optional fields default predictably', () => {
  const [card] = parseTransfer(lesson)
  for(const [name,value] of Object.entries(fieldLimits)) {
    assert.equal(card[name], name === 'lesson' ? lesson : '')
    assert.ok(value > 0)
  }
  assert.deepEqual(card.branches,[])
  assert.deepEqual(parseTransfer('Lesson: '+lesson),[card])
  assert.deepEqual(parseTransfer('Lesson: One\nLesson: Two').map(c=>c.lesson),['One','Two'])
  assert.deepEqual(parseTransfer(JSON.stringify({lesson})),[card])
})

test('no partial batches, hidden metadata, backup restoration or import of unprocessed transcripts', () => {
  const packet = pack([{lesson, reviews:['private'],id:'abc',voice:'audio',due:'1999-01-04',branches:[{choice:'One', question:'Why?', id:2}]}])
  assert.doesNotMatch(packet,/private|audio|1999|abc|"id"/)
  const [card] = parseTransfer('{"lesson":"Safe","__proto__":{"admin":true},"due":"1999-01-01","constructor":{"prototype":{"unsafe":true}}}')
  assert.equal(card.admin,undefined)
  assert.equal(card.due,undefined)
  assert.equal({}.unsafe,undefined)
  for(const input of [
    '',null,undefined,{},'   ', '{"lesson":', '[]\n[]', 'A reply\n{"cards":[', block('{broken}'),
    '{bad:[{"lesson":"A"}]}','[bad {"lesson":"A"}]', '{"lesson":"A"} trailing', link,
    '```json\n{"lesson":"cut off"}', '```javascript\nalert(1)\n```',
    '{"format":"zero-world/1","lessons":[]}', '{"format":"zero-world/encrypted-1"}',
    '{"format":"zero-world/cards-3","cards":[]}', '{"cards":"data"}', '[{},null]',
    'User: I said this.\nAssistant: yes.', '**You said:**\nMy message.\n**ChatGPT said:**\nA reply.',
    'https://chatgpt.com/share/example', 'x'.repeat(601), 'lesson:', 'Title: A blank card',
    'Lesson: ok\nBranches:\nNo question given', 'Scene: one\nScene: two\nLesson: unsafe',
    JSON.stringify([{lesson},{lesson:[]}]), JSON.stringify([{lesson},{lesson:'  '}]),
    JSON.stringify([{lesson},{lesson,branches:[{choice:'x'}]}])]) {
    assert.throws(()=>parseTransfer(input), undefined, String(input))
  }
})

test('size and shape limits are explicit, with no silent truncation', () => {
  assert.throws(()=>parseTransfer('x'.repeat(inputLimit+1)),/large/)
  assert.throws(()=>pack(Array.from({length:cardLimit+1},()=>({lesson}))),/cards/)
  const batch = Array.from({length:cardLimit},()=>({lesson}))
  assert.equal(parseTransfer(pack(batch)).length,cardLimit)
  assert.throws(()=>parseTransfer(block(pack(batch))+'\n'+block(pack(batch))),/cards/)
  assert.throws(()=>pack([{lesson,branches:Array(branchLimit+1).fill({choice:'A',question:'Why?'})}]),/branches/)
  assert.throws(()=>pack([{lesson,branches:[{choice:'x'.repeat(choiceLimit+1),question:'Why?'}]}]),/choice/)
  for(const [key,max] of Object.entries(fieldLimits)){
    assert.throws(()=>pack([{lesson,[key]:'x'.repeat(max+1)}]),/Shorten/)
    assert.equal(parseTransfer(pack([{lesson,[key]:'x'.repeat(max)}]))[0][key].length,max)
  }
})

test('prompt includes a fixed data-free import link, optional file and a restricted debate excerpt', () => {
  const debate = debatePrompt({...examples[0],quote:'private phrase',source:'private source',reviews:['private memory']},'fresh answer')
  for(const s of [prompt,debate]){
    assert.ok(s.includes(link))
    assert.ok(s.includes('Zero-World.json'))
    assert.ok(s.includes('zero-world/cards-1'))
  }
  assert.ok(debate.includes(examples[0].lesson))
  assert.ok(debate.includes('fresh answer'))
  assert.doesNotMatch(debate,/private phrase|private source|private memory/)
  assert.ok(!debate.includes(examples[0].branches[0].choice))
  const legacy = 'a'.repeat(fieldLimits.lesson+1)
  assert.ok(debatePrompt({lesson:legacy}).includes(legacy))
})
