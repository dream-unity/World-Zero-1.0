import {test} from 'node:test';
import assert from 'node:assert/strict';
import {suggest,suggestAI,aiAvailability} from './guide.js';

test('split plain clauses without changing wording or certainty', () => {
  const account = 'I saw a smile, felt nervous and I thought she liked me. I imagined meeting again. I wanted a coffee. I didn’t know her name.';
  assert.deepEqual(suggest(account, 'investigate').fields, {
    observed: 'I saw a smile', felt: 'felt nervous', inferred:'I thought she liked me.',
    imagined:'I imagined meeting again.', wanted:'I wanted a coffee.', unknown:'I didn’t know her name.'
  });
});
test('reported speech and mental states have different sources', () => {
  const account = 'She said “I am tired and I wanted to go.” I felt sad but I didn’t know why. She was angry.';
  const {fields} = suggest(account, 'investigate');
  assert.equal(fields.observed,'She said “I am tired and I wanted to go.”');
  assert.equal(fields.felt,'I felt sad');
  assert.equal(fields.inferred,'She was angry.');
  assert.equal(fields.wanted,'');
  assert.equal(fields.unknown,'I didn’t know why.');
  for (const snippet of Object.values(fields)) assert.ok(account.includes(snippet));
});
test('five distinct modes share evidence and support refocusing', () => {
  const body = 'I arrived late for lunch at the café. The room was noisy. I ate excellent food.';
  const prompts = ['listen','investigate','develop','challenge','compress'].map(m=>suggest(body,m));
  assert.equal(new Set(prompts.map(p=>p.question)).size,5);
  assert.ok(prompts.every(p=>p.fields.observed===prompts[0].fields.observed));
  assert.ok(prompts[0].tags.includes('Environment'));
  assert.ok(prompts[0].tags.includes('Timing'));
  assert.equal(prompts[0].tags[0],'Food');
  const again = suggest(body,'compress','Timing');
  assert.equal(again.tags[0],'Timing');
  assert.notEqual(again.lesson,prompts[0].lesson);
  for (const k of ['cue','action','exception','lesson']) assert.ok(again[k]);
});
test('missing or sparse text never manufactures an experience', () => {
  const empty = suggest('', 'listen');
  assert.deepEqual(empty.tags,[]);
  assert.equal(empty.lesson,'');
  const draft = suggest('A blue hill','unknown mode');
  assert.ok(Object.values(draft.fields).every(v=>v===''));
  assert.ok(draft.cue && draft.lesson && draft.question);
});
test('topic and account retain exact input boundaries', () => {
  const body='I stayed at work until 7.30 pm. I kept thinking about my exam. I felt as if I had failed.';
  const draft=suggest(body,'develop','Learning');
  assert.equal(draft.tags[0], 'Learning');
  assert.equal(draft.fields.observed,'I stayed at work until 7.30 pm.');
  assert.ok(draft.fields.inferred.includes('I felt as if I had failed.'));
  assert.deepEqual(draft,suggest(body,'develop','Learning'));
});
test('availability probe and unauthorised download never create sessions', async t => {
  const original = globalThis.LanguageModel;
  t.after(()=>{globalThis.LanguageModel=original});
  globalThis.LanguageModel = undefined;
  assert.equal(await aiAvailability(),'unavailable');
  let created = false;
  globalThis.LanguageModel = { availability: async ()=>'downloadable', create(){created=true} };
  assert.equal(await aiAvailability(),'downloadable');
  await assert.rejects(suggestAI('The bus came late.', 'listen'),/button/);
  assert.equal(created,false);
});
test('on-device adapter ignores invented fields and cleans up even after bad output', async t => {
  const original = globalThis.LanguageModel;
  t.after(()=>{globalThis.LanguageModel=original});
  const output = {lesson:'Time matters.', cue:'I plan', action:'allow time', exception:'Unless timing is flexible.', question:'What changed?', detail:'Check the time.', fields:{felt:'angry'},tags:['new label']};
  let destroyed = 0;
  globalThis.LanguageModel = {
    availability:async ()=>'available',
    create:async () => ({
      async prompt(data,opts){
        assert.equal(JSON.parse(data).account,'The bus arrived late.');
        assert.ok(opts.responseConstraint);
        return JSON.stringify(output);
      },
      destroy(){destroyed++}
    })
  };
  const draft = await suggestAI('The bus arrived late.','develop');
  assert.equal(draft.fields.felt,'');
  assert.equal(draft.tags[0],'Timing');
  assert.equal(draft.lesson,'Time matters.');
  output.lesson='<script>bad</script>';
  await assert.rejects(suggestAI('The bus arrived late.','develop'),/usable draft/);
  assert.equal(destroyed,2);
});
