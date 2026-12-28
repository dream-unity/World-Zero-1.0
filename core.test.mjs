import test from 'node:test'
import assert from 'node:assert/strict'
import {day,after,makeLesson,queue,fresh,assertDB,plan,tagsOf,recordEvent,promptFor,types} from './core.js'
test('date logic uses calendar days including leap days and DST',()=>{
 assert.equal(after(1,'2028-02-28'),'2028-02-29')
 assert.equal(after(1,'2026-10-04'),'2026-10-05')
 assert.equal(after(1,'2026-12-31'),'2027-01-01')
})
test('reviews advance on due dates, with a ceiling and early practice guard',()=>{
 let l=makeLesson({text:'Try again'})
 let now=l.due
 for (const n of [1,3,7,14,30,90,180,180]){
  Object.assign(l,plan(l,'good',now));assert.equal(l.due,after(n,now));assert.equal(plan(l,'easy',now).due,l.due);now=l.due
 }
 assert.equal(plan(l,'again',now).due,after(1,now))
 assert.equal(plan(l,'hard',now).due,after(90,now))
})
test('a missed opportunity, later recognition and a counterexample are distinct',()=>{
 let l=makeLesson({text:'Rest'});l.due=after(30);l.level=5
 recordEvent(l,-1,'None');assert.equal(l.level,5);assert.equal(l.due,after(30))
 recordEvent(l,2,'Late');assert.equal(l.due,after(1))
 recordEvent(l,7,'A counterexample');assert.equal(l.due,day());assert.equal(l.events.length,3)
})
test('due queue, archived lessons and validation',()=>{
 let db=fresh(),l=makeLesson({text:'Be curious'});db.lessons.push(l)
 assert.equal(queue(db).length,1);l.archived=true;assert.equal(queue(db).length,0)
 assertDB(JSON.parse(JSON.stringify(db)))
 l.id='"><script>';assert.throws(()=>assertDB(db))
 assert.throws(()=>assertDB({}))
})
test('ten distinct prompts never display original accounts',()=>{
 let l=makeLesson({text:'Unrevealed wisdom',tags:['math','Rest','rest']})
 assert.deepEqual(tagsOf(l.tags),['math','Rest'])
 const prompts=types.map((k,i)=>promptFor(l,i))
 assert.equal(new Set(prompts.map(p=>p.question)).size,10)
 assert.ok(!JSON.stringify(prompts).includes(l.text))
})
